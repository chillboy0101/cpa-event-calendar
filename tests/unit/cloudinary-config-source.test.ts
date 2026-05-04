import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const cloudinarySource = readFileSync("src/lib/cloudinary.ts", "utf8");
const evidenceStorageSource = readFileSync("src/lib/storage/evidence.ts", "utf8");
const backendStatusSource = readFileSync("src/lib/system/backend-status.ts", "utf8");
const envExampleSource = readFileSync(".env.example", "utf8");

describe("private evidence storage configuration", () => {
  it("allows either Cloudflare R2 or Cloudinary credentials", () => {
    expect(evidenceStorageSource).toContain("CLOUDFLARE_R2_BUCKET");
    expect(evidenceStorageSource).toContain("PutObjectCommand");
    expect(evidenceStorageSource).toContain("uploadCloudinaryAttachment");
    expect(cloudinarySource).toContain("CLOUDINARY_URL");
    expect(cloudinarySource).toContain("cloudinary.config(true)");
    expect(backendStatusSource).toContain("getEvidenceStorageProvider");
    expect(envExampleSource).toContain("CLOUDFLARE_R2_BUCKET=");
    expect(envExampleSource).toContain("CLOUDINARY_URL=");
  });
});
