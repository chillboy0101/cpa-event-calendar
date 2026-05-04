import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password security", () => {
  it("hashes with Argon2id and verifies the original password only", async () => {
    const hash = await hashPassword("Admin@2026!");

    expect(hash).toContain("$argon2id$");
    await expect(verifyPassword(hash, "Admin@2026!")).resolves.toBe(true);
    await expect(verifyPassword(hash, "wrong-password")).resolves.toBe(false);
  });
});
