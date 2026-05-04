import { describe, expect, it } from "vitest";
import {
  buildPrivateCloudinaryFolder,
  validateAttachmentPolicy,
} from "@/lib/uploads";

describe("upload policy", () => {
  it("accepts official event document and image MIME types under the size limit", () => {
    expect(
      validateAttachmentPolicy({
        name: "event-brief.pdf",
        size: 2_000_000,
        type: "application/pdf",
      }),
    ).toEqual({ ok: true, kind: "document" });

    expect(
      validateAttachmentPolicy({
        name: "event-photo.png",
        size: 1_000_000,
        type: "image/png",
      }),
    ).toEqual({ ok: true, kind: "image" });
  });

  it("rejects executable or oversized files", () => {
    expect(validateAttachmentPolicy({ name: "tool.exe", size: 10, type: "application/x-msdownload" })).toMatchObject({
      ok: false,
    });
    expect(validateAttachmentPolicy({ name: "large.pdf", size: 30_000_000, type: "application/pdf" })).toMatchObject({
      ok: false,
    });
  });

  it("uses private event-specific Cloudinary folders", () => {
    expect(buildPrivateCloudinaryFolder("evt-123")).toBe("gra/cpa-event-calendar/events/evt-123/private");
  });
});
