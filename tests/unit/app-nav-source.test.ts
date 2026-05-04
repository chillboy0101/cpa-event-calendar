import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appNavSource = readFileSync("src/components/app-nav.tsx", "utf8");
const appShellSource = readFileSync("src/components/app-shell.tsx", "utf8");

describe("app navigation source", () => {
  it("does not render a separate home shortcut before the calendar navigation", () => {
    expect(appNavSource).not.toContain("Home");
    expect(appNavSource).not.toContain("href=\"/calendar\"\n        className");
    expect(appNavSource).toContain("CalendarDays");
    expect(appNavSource).toContain("navItems");
  });

  it("hides the side and mobile navigation for staff users", () => {
    expect(appShellSource).toContain('const showNavigation = user?.role === "admin"');
    expect(appShellSource).toContain("{showNavigation ? (");
    expect(appShellSource).toContain("showNavigation ? \"min-h-screen md:pl-16\" : \"min-h-screen\"");
    expect(appShellSource).toContain('showNavigation ? "px-4 py-4 pb-24 md:px-6 md:py-6"');
  });

  it("lets public visitors use the app shell with an admin sign-in button", () => {
    expect(appShellSource).toContain("user: SessionUser | null");
    expect(appShellSource).toContain('href="/login"');
    expect(appShellSource).toContain("Sign in");
    expect(appShellSource).toContain("{user ? (");
    expect(appShellSource).toContain("{!user ? (");
  });
});
