import { describe, expect, it } from "vitest";
import { canPerform, requireRole } from "@/lib/rbac";

describe("role permissions", () => {
  it("allows admins to confirm events and manage sections", () => {
    expect(canPerform({ role: "admin" }, "confirm:event")).toBe(true);
    expect(canPerform({ role: "admin" }, "manage:sections")).toBe(true);
  });

  it("keeps staff focused on drafts and remarks", () => {
    expect(canPerform({ role: "staff" }, "create:event")).toBe(true);
    expect(canPerform({ role: "staff" }, "add:remark")).toBe(true);
    expect(canPerform({ role: "staff" }, "confirm:event")).toBe(false);
  });

  it("throws a clear authorization error for missing role access", () => {
    expect(() => requireRole({ role: "staff" }, "manage:users")).toThrow(
      "You do not have permission to manage users.",
    );
  });
});
