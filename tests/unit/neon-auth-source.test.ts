import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const neonAuthSource = readFileSync("src/lib/auth/neon-auth.ts", "utf8");
const credentialsSource = readFileSync("src/lib/auth/credentials.ts", "utf8");
const routeSource = readFileSync("src/app/api/auth/[...path]/route.ts", "utf8");
const envExampleSource = readFileSync(".env.example", "utf8");

describe("Neon Auth source", () => {
  it("keeps Neon Auth optional and mounted behind the existing login screen", () => {
    expect(neonAuthSource).toContain("createNeonAuth");
    expect(neonAuthSource).toContain("NEON_AUTH_BASE_URL");
    expect(neonAuthSource).toContain("NEON_AUTH_COOKIE_SECRET");
    expect(credentialsSource).toContain("signInWithNeonAuth");
    expect(routeSource).toContain("getNeonAuth().handler()");
    expect(envExampleSource).toContain("NEON_AUTH_BASE_URL=");
    expect(envExampleSource).toContain("NEON_AUTH_COOKIE_SECRET=");
  });
});
