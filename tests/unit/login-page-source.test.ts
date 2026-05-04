import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const loginSource = readFileSync("src/app/login/page.tsx", "utf8");
const loginFormSource = readFileSync("src/components/auth/login-form.tsx", "utf8");
const authActionsSource = readFileSync("src/app/actions/auth.ts", "utf8");

describe("login page source", () => {
  it("centers the sign in form over the GRA secondary watermark on all viewports", () => {
    expect(loginSource).toContain("/brand/gra-secondary-watermark.png");
    expect(loginSource).toContain("min-h-[100dvh]");
    expect(loginSource).toContain("items-center justify-center");
    expect(loginSource).toContain("scale-[1.75]");
    expect(loginSource).not.toContain("lg:grid-cols");
  });

  it("uses server-action feedback instead of a static login error query", () => {
    expect(loginSource).toContain("LoginForm");
    expect(loginSource).not.toContain('params.error === "invalid"');
    expect(loginFormSource).toContain("useActionState");
    expect(loginFormSource).toContain("aria-live");
    expect(loginFormSource).toContain("handleFieldChange");
    expect(authActionsSource).toContain("signInWithFeedbackAction");
    expect(authActionsSource).toContain("The authentication service could not complete the request.");
  });
});
