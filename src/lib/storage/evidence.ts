import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { uploadPrivateAttachment as uploadCloudinaryAttachment } from "@/lib/cloudinary";
import { buildAttachmentPublicId } from "@/lib/uploads";

type EvidenceUploadResult = {
  public_id: string;
  provider: "cloudflare-r2" | "cloudinary";
};

function hasR2Env(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_R2_ACCOUNT_ID &&
      process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
      process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
      process.env.CLOUDFLARE_R2_BUCKET,
  );
}

function createR2Client(): S3Client {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID;
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error("Cloudflare R2 private storage is not configured.");
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

async function uploadR2Attachment(file: File, eventId: string): Promise<EvidenceUploadResult> {
  const bucket = process.env.CLOUDFLARE_R2_BUCKET;
  if (!bucket) throw new Error("Cloudflare R2 bucket is not configured.");

  const key = buildAttachmentPublicId(eventId, file.name);
  const bytes = Buffer.from(await file.arrayBuffer());

  await createR2Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: file.type || "application/octet-stream",
      Metadata: {
        eventId,
        originalName: file.name,
      },
    }),
  );

  return {
    public_id: `r2://${bucket}/${key}`,
    provider: "cloudflare-r2",
  };
}

export async function uploadPrivateAttachment(file: File, eventId: string): Promise<EvidenceUploadResult> {
  if (hasR2Env()) return uploadR2Attachment(file, eventId);

  const uploaded = await uploadCloudinaryAttachment(file, eventId);
  return {
    public_id: uploaded.public_id,
    provider: "cloudinary",
  };
}

export function getEvidenceStorageProvider(): "cloudflare-r2" | "cloudinary" | "missing" {
  if (hasR2Env()) return "cloudflare-r2";

  const hasCloudinary =
    Boolean(process.env.CLOUDINARY_URL) ||
    Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

  return hasCloudinary ? "cloudinary" : "missing";
}
