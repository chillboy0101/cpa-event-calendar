import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const authActionsSource = readFileSync("src/app/actions/auth.ts", "utf8");
const eventsActionsSource = readFileSync("src/app/actions/events.ts", "utf8");

describe("password reset invite source", () => {
  it("sends reset email invites from admin actions instead of direct admin resets", () => {
    expect(eventsActionsSource).toContain("requestPasswordResetAction");
    expect(eventsActionsSource).toContain("requestPasswordResetRecord");
    expect(eventsActionsSource).toContain("sendPasswordResetEmail");
    expect(eventsActionsSource).not.toContain("resetUserPasswordAction");
  });

  it("has a public reset password action for users to set their own password", () => {
    const resetPageSource = readFileSync("src/app/reset-password/page.tsx", "utf8");

    expect(authActionsSource).toContain("completePasswordResetAction");
    expect(resetPageSource).toContain("Reset Password");
    expect(resetPageSource).toContain('name="token"');
    expect(resetPageSource).toContain('name="password"');
    expect(resetPageSource).toContain('name="confirmPassword"');
  });
});
