import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const usersPageSource = readFileSync("src/app/(app)/admin/users/page.tsx", "utf8");
const usersClientSource = readFileSync("src/components/admin/users-admin-client.tsx", "utf8");

describe("users admin page source", () => {
  it("renders explicit edit-then-save user controls without direct password resets", () => {
    expect(usersClientSource).toContain("updateUserAction");
    expect(usersClientSource).toContain("Edit");
    expect(usersClientSource).toContain("Save User");
    expect(usersClientSource).toContain("Cancel Edit");
    expect(usersClientSource).toContain("onCancel");
    expect(usersClientSource).toContain("requestPasswordResetAction");
    expect(usersClientSource).toContain("restoreUserAction");
    expect(usersClientSource).toContain("Send Reset Email");
    expect(usersClientSource).toContain("Restore Access");
    expect(usersClientSource).not.toContain("resetUserPasswordAction");
    expect(usersClientSource).not.toContain("New temporary password");
    expect(usersClientSource).not.toContain("<th className=\"border-b border-border px-4 py-3\">Password Reset</th>");
  });

  it("does not ask admins to type temporary passwords for new users", () => {
    expect(usersClientSource).not.toContain("Temporary password");
    expect(usersClientSource).not.toContain('name="password"');
    expect(usersClientSource).toContain("A secure temporary password will be generated and emailed to the user.");
  });

  it("does not render the backend status card on the users page", () => {
    expect(usersPageSource).not.toContain("System Backend");
    expect(usersClientSource).not.toContain("System Backend");
    expect(usersPageSource).not.toContain("getBackendStatus");
  });

  it("uses a table with a top-right add user modal", () => {
    expect(usersPageSource).toContain("UsersAdminClient");
    expect(usersClientSource).toContain("<table");
    expect(usersClientSource).toContain("hidden lg:block");
    expect(usersClientSource).toContain("lg:hidden");
    expect(usersClientSource).toContain("table-fixed");
    expect(usersClientSource).toContain('role="dialog"');
    expect(usersClientSource).toContain("New User");
    expect(usersClientSource).toContain("Add User");
    expect(usersClientSource).not.toContain("overflow-x-auto");
    expect(usersClientSource).not.toContain("min-w-[1100px]");
  });

  it("renders mobile user cards as summaries until edit mode is opened", () => {
    expect(usersClientSource).toContain("user-mobile-summary");
    expect(usersClientSource).toContain("user-mobile-edit");
    expect(usersClientSource).toContain("isEditing ? (");
    expect(usersClientSource).not.toContain(">User</p>");
  });

  it("supports searching users from one responsive toolbar", () => {
    expect(usersClientSource).toContain("searchQuery");
    expect(usersClientSource).toContain("filteredUsers");
    expect(usersClientSource).toContain('aria-label="Search users"');
    expect(usersClientSource).toContain('placeholder="Search users"');
    expect(usersClientSource).toContain("filteredUsers.map");
    expect(usersClientSource).toContain("md:flex-row md:items-center md:justify-between");
    expect(usersClientSource).toContain("md:w-auto md:items-center");
  });

  it("keeps mobile action buttons in one row and uses field-sized role/status boxes", () => {
    expect(usersClientSource).toContain("grid w-full grid-cols-3");
    expect(usersClientSource).toContain("min-w-0 justify-center");
    expect(usersClientSource).toContain('className="w-full"');
    expect(usersClientSource).toContain("h-10 w-full");
    expect(usersClientSource).toContain("pr-8");
  });

  it("uses a horizontal desktop action row so reset email does not wrap", () => {
    expect(usersClientSource).toContain("lg:flex lg:w-full lg:flex-nowrap lg:justify-end");
    expect(usersClientSource).toContain("lg:whitespace-nowrap");
    expect(usersClientSource).not.toContain("lg:grid lg:w-full lg:grid-cols-3");
  });
});
