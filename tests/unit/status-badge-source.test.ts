import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const statusBadgeSource = readFileSync("src/components/ui/status-badge.tsx", "utf8");
const usersClientSource = readFileSync("src/components/admin/users-admin-client.tsx", "utf8");

describe("status display source", () => {
  it("uses boxed status labels instead of pill labels", () => {
    expect(statusBadgeSource).toContain("rounded-md");
    expect(statusBadgeSource).not.toContain("rounded-full");
    expect(usersClientSource).not.toContain("rounded-full");
    expect(usersClientSource).toContain("border-emerald");
  });
});
