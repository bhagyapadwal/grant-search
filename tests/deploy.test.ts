import { expect, test, vi } from "vitest";
import { deploy } from "../scripts/deploy";

vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn().mockResolvedValue(undefined) }));

const url = "https://api.cloudflare.com/client/v4/accounts/account/pages/projects";
const project = { name: "cabusinessgrants", subdomain: "cabusinessgrants.pages.dev", production_branch: "main" };
const missing = () => Response.json({ success: false, errors: [{ code: 8000007 }] }, { status: 404 });
const found = (changes = {}) => Response.json({ success: true, result: { ...project, ...changes } });
const deployment = (status: string, id = "new") => found({
  latest_deployment: { id, environment: "production", latest_stage: { name: "deploy", status } },
});

function fake(...responses: Response[]) {
  const request = vi.fn<typeof fetch>(async () => {
    const response = responses.shift();
    if (!response) throw new Error("Unexpected request");
    return response;
  });
  const upload = vi.fn();
  return { request, upload, run: () => deploy("account", "token", request, upload) };
}

test("uses the approved project and waits for a new successful deployment", async () => {
  const api = fake(deployment("success", "old"), deployment("success", "old"),
    deployment("active"), deployment("success"));
  await api.run();
  expect(api.upload).toHaveBeenCalledOnce();
  expect(api.request).toHaveBeenCalledTimes(4);
  expect(api.request.mock.calls.every(([path, options]) =>
    path === url + "/cabusinessgrants" && options?.method === "GET")).toBe(true);
});

test("only a missing project is created before upload", async () => {
  const api = fake(missing(), found(), deployment("success"));
  await api.run();
  expect(api.request).toHaveBeenNthCalledWith(2, url, expect.objectContaining({
    method: "POST", body: JSON.stringify({ name: "cabusinessgrants", production_branch: "main" }),
  }));
  expect(api.upload).toHaveBeenCalledOnce();
  expect(api.upload.mock.invocationCallOrder[0]).toBeGreaterThan(api.request.mock.invocationCallOrder[1]);
});

test.each([true, false])("rejects a random suffix even on later runs (new project %s)", async create => {
  const wrong = found({ subdomain: "cabusinessgrants-xyz.pages.dev" });
  const api = create ? fake(missing(), wrong) : fake(wrong);
  await expect(api.run()).rejects.toThrow("Expected cabusinessgrants.pages.dev on main");
  expect(api.upload).not.toHaveBeenCalled();
  expect(api.request).toHaveBeenCalledTimes(create ? 2 : 1);
});

test.each([401, 403, 404, 500])("HTTP %i with another error never triggers creation", async status => {
  const api = fake(Response.json({ success: false, errors: [{ code: 10000, message: "private" }] }, { status }));
  await expect(api.run()).rejects.toThrow(new Error(`Cloudflare Pages lookup failed (HTTP ${status}).`));
  expect(api.request).toHaveBeenCalledOnce();
  expect(api.upload).not.toHaveBeenCalled();
});

test("network errors stop without exposing diagnostics or creating a project", async () => {
  const api = fake();
  api.request.mockRejectedValueOnce(new Error("private"));
  await expect(api.run()).rejects.toThrow(new Error("Cloudflare Pages request failed. Check connectivity."));
  expect(api.request).toHaveBeenCalledOnce();
  expect(api.upload).not.toHaveBeenCalled();
});

test("a failed creation cannot trigger another creation or an upload", async () => {
  const api = fake(missing(), missing());
  await expect(api.run()).rejects.toThrow("creation failed");
  expect(api.request).toHaveBeenCalledTimes(2);
  expect(api.upload).not.toHaveBeenCalled();
});

test("refuses a different production branch or an unfinished deployment", async () => {
  for (const response of [found({ production_branch: "other" }), deployment("active")]) {
    const api = fake(response);
    await expect(api.run()).rejects.toThrow();
    expect(api.upload).not.toHaveBeenCalled();
  }
});

test("a failed deployment fails the job even if Wrangler returned success", async () => {
  const api = fake(found(), deployment("failure"));
  await expect(api.run()).rejects.toThrow("did not publish");
  expect(api.upload).toHaveBeenCalledOnce();
});

test("an upload error stops immediately", async () => {
  const api = fake(found());
  api.upload.mockImplementation(() => { throw new Error("Upload failed"); });
  await expect(api.run()).rejects.toThrow("Upload failed");
  expect(api.request).toHaveBeenCalledOnce();
});

test("a stale deployment cannot count as confirmation", async () => {
  const api = fake(...Array.from({ length: 61 }, () => deployment("success", "old")));
  await expect(api.run()).rejects.toThrow("has not confirmed deployment");
  expect(api.upload).toHaveBeenCalledOnce();
});
