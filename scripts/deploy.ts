import { spawnSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { z } from "zod";

const name = "cabusinessgrants";
const address = name + ".pages.dev";
const project = z.object({
  name: z.literal(name),
  subdomain: z.string(),
  production_branch: z.string(),
  latest_deployment: z.object({
    id: z.string(),
    environment: z.string(),
    latest_stage: z.object({ name: z.string(), status: z.string() }),
  }).nullish(),
});

// Wrangler uses 8000007 for a missing Pages project. A generic 404 isn't enough.
const missing = z.object({
  success: z.literal(false),
  errors: z.tuple([z.object({ code: z.literal(8000007) })]),
});
const success = z.object({ success: z.literal(true), result: project });
const failed = new Set(["failure", "canceled", "skipped"]);

export async function deploy(account: string, token: string, request: typeof fetch, upload: () => void) {
  if (!account || !token) throw new Error("Missing Cloudflare credentials.");
  const projects = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/pages/projects`;

  async function getProject(action: "check" | "create" | "poll"): Promise<z.infer<typeof project>> {
    const create = action === "create";
    const response = await request(create ? projects : projects + "/" + name, {
      method: create ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: create ? JSON.stringify({ name, production_branch: "main" }) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    }).catch(() => { throw new Error("Cloudflare Pages request failed. Check connectivity."); });
    const body = await response.json().catch(() => null);
    if (action === "check" && response.status === 404 && missing.safeParse(body).success) {
      return getProject("create");
    }
    const parsed = success.safeParse(body);
    if (!response.ok || !parsed.success) {
      throw new Error(`Cloudflare Pages ${create ? "creation" : "lookup"} failed (HTTP ${response.status}).`);
    }
    const result = parsed.data.result;
    if (result.subdomain !== address || result.production_branch !== "main") {
      throw new Error(`Expected ${address} on main. Stop and ask the owner before using another address.`);
    }
    return result;
  }

  const previous = (await getProject("check")).latest_deployment;
  const stage = previous?.latest_stage;
  if (stage && !failed.has(stage.status) && !(stage.name === "deploy" && stage.status === "success")) {
    throw new Error("A Pages deployment is still in progress. Retry once it finishes.");
  }

  upload();
  // Wrangler can exit zero before Pages confirms success. Hold the Actions
  // concurrency slot until we see the new production deployment finish.
  for (let attempt = 0; attempt < 60; attempt++) {
    const latest = (await getProject("poll")).latest_deployment;
    if (latest && latest.id !== previous?.id) {
      const { name, status } = latest.latest_stage;
      if (latest.environment !== "production" || failed.has(status)) {
        throw new Error("Pages did not publish the production deployment.");
      }
      if (name === "deploy" && status === "success") return;
    }
    await wait(5000);
  }
  throw new Error("Pages has not confirmed deployment. Check its status before retrying.");
}

if (import.meta.main) {
  await deploy(process.env.CLOUDFLARE_ACCOUNT_ID ?? "", process.env.CLOUDFLARE_API_TOKEN ?? "", fetch, () => {
    // Keep Wrangler diagnostics and account details out of the public run log.
    const result = spawnSync("./node_modules/.bin/wrangler", [
      "pages", "deploy", "dist", "--project-name", name, "--branch", "main",
    ], { stdio: "ignore" });
    if (result.status !== 0) throw new Error("Wrangler upload failed. Check the Pages dashboard.");
  });
  console.log(`Published https://${address}/`);
}
