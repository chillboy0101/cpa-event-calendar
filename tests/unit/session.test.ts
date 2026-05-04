import { describe, expect, it } from "vitest";
import { createLocalSessionToken, readLocalSessionUserId } from "@/lib/auth/session";

describe("local development sessions", () => {
  it("uses signed stateless tokens that can be read across workers", () => {
    const token = createLocalSessionToken("user-admin", new Date(Date.now() + 60_000));

    expect(readLocalSessionUserId(token)).toBe("user-admin");
  });

  it("rejects tampered and expired local session tokens", () => {
    const valid = createLocalSessionToken("user-admin", new Date(Date.now() + 60_000));
    const expired = createLocalSessionToken("user-admin", new Date(Date.now() - 60_000));
    const parts = valid.split(".");
    const tampered = `${parts[0]}.${parts[1]}.${parts[2] === "x" ? "y" : "x"}`;

    expect(readLocalSessionUserId(tampered)).toBeNull();
    expect(readLocalSessionUserId(expired)).toBeNull();
  });
});
