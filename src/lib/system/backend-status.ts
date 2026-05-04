import { hasDatabaseUrl } from "@/lib/db";
import { getEvidenceStorageProvider } from "@/lib/storage/evidence";

export type BackendStatusItem = {
  name: string;
  state: "connected" | "missing" | "inactive";
  detail: string;
};

function hasEnv(name: string): boolean {
  return Boolean(process.env[name]);
}

export function getBackendStatus(): BackendStatusItem[] {
  const storageProvider = getEvidenceStorageProvider();
  const neonAuthConfigured = hasEnv("NEON_AUTH_BASE_URL") && hasEnv("NEON_AUTH_COOKIE_SECRET");

  return [
    {
      name: "Neon Postgres",
      state: hasDatabaseUrl() ? "connected" : "missing",
      detail: hasDatabaseUrl() ? "Persistent database active" : "Using in-memory development data",
    },
    {
      name: "Neon Auth",
      state: neonAuthConfigured ? "connected" : "inactive",
      detail: neonAuthConfigured ? "Managed auth enabled" : "Using CPA Neon-backed sessions",
    },
    {
      name: "Evidence Storage",
      state: storageProvider === "missing" ? "missing" : "connected",
      detail:
        storageProvider === "cloudflare-r2"
          ? "Cloudflare R2 private uploads active"
          : storageProvider === "cloudinary"
            ? "Cloudinary private uploads active"
            : "Cloudflare R2 or Cloudinary env vars required",
    },
  ];
}
