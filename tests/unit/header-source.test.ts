import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appShellSource = readFileSync("src/components/app-shell.tsx", "utf8");
const loginPageSource = readFileSync("src/app/login/page.tsx", "utf8");
const eventActionsSource = readFileSync("src/app/actions/events.ts", "utf8");

describe("header and event creation source", () => {
  it("removes secondary organization labels from the app and login headers", () => {
    expect(appShellSource).not.toContain("Communication and Public Affairs");
    expect(loginPageSource).not.toContain("Ghana Revenue Authority");
    expect(appShellSource).toContain("CPA Event Calendar");
    expect(loginPageSource).toContain("CPA Event Calendar");
  });

  it("uses a blue sign out button and centers the login brand", () => {
    expect(appShellSource).toContain('<Button className="h-9 px-3" title="Sign out">');
    expect(appShellSource).not.toContain('<Button variant="secondary" className="h-9 px-3" title="Sign out">');
    expect(loginPageSource).toContain("mb-8 flex items-center justify-center gap-3");
  });

  it("redirects users to the created event detail page after save", () => {
    expect(eventActionsSource).toContain("const event = await createEventRecord");
    expect(eventActionsSource).toContain("redirect(`/events/${event.id}`)");
  });
});
