import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const recordsClientSource = readFileSync("src/components/events/section-records-client.tsx", "utf8");
const actionsSource = readFileSync("src/app/actions/events.ts", "utf8");
const storeSource = readFileSync("src/lib/data/store.ts", "utf8");
const memoryStoreSource = readFileSync("src/lib/data/memory-store.ts", "utf8");
const typesSource = readFileSync("src/lib/types.ts", "utf8");

describe("section records source", () => {
  it("tracks record authors so only creators or admins can correct them", () => {
    expect(typesSource).toContain("authorId");
    expect(recordsClientSource).toContain("currentUser: SessionUser | null");
    expect(recordsClientSource).toContain('currentUser?.role === "admin" || remark.authorId === currentUser?.id');
  });

  it("wires edit and delete actions for event section records", () => {
    expect(recordsClientSource).toContain("updateRemarkAction");
    expect(recordsClientSource).toContain("deleteRemarkAction");
    expect(recordsClientSource).toContain("Edit");
    expect(recordsClientSource).toContain("Save Record");
    expect(recordsClientSource).toContain("Delete");
    expect(actionsSource).toContain("updateRemarkAction");
    expect(actionsSource).toContain("deleteRemarkAction");
    expect(storeSource).toContain("updateRemarkRecord");
    expect(storeSource).toContain("deleteRemarkRecord");
    expect(memoryStoreSource).toContain("updateRemark");
    expect(memoryStoreSource).toContain("deleteRemark");
  });
});
