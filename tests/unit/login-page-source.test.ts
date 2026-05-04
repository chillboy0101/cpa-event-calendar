import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const loginSource = readFileSync("src/app/login/page.tsx", "utf8");

describe("login page source", () => {
  it("centers the sign in form over the GRA secondary watermark on all viewports", () => {
    expect(loginSource).toContain("/brand/gra-secondary-watermark.png");
    expect(loginSource).toContain("min-h-[100dvh]");
    expect(loginSource).toContain("items-center justify-center");
    expect(loginSource).toContain("scale-[1.75]");
    expect(loginSource).not.toContain("lg:grid-cols");
  });
});
