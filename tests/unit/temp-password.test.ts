import { describe, expect, it } from "vitest";
import { generateTemporaryPassword } from "@/lib/auth/temp-password";

describe("temporary password generation", () => {
  it("creates a long mixed-character password for new user invites", () => {
    const password = generateTemporaryPassword();

    expect(password.length).toBeGreaterThanOrEqual(18);
    expect(password).toMatch(/[A-Z]/);
    expect(password).toMatch(/[a-z]/);
    expect(password).toMatch(/[0-9]/);
    expect(password).toMatch(/[!@#$%^&*]/);
  });
});
