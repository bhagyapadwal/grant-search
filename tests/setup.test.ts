import { expect, test } from "vitest";

test("the project runs on Node 26", () => {
  expect(process.versions.node.split(".")[0]).toBe("26");
});
