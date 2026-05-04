import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { buildAttachmentPublicId, buildPrivateCloudinaryFolder } from "@/lib/uploads";

let configured = false;

function getCloudinary() {
  if (!configured) {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_URL } = process.env;
    if (!CLOUDINARY_URL && (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET)) {
      throw new Error("Cloudinary private storage is not configured.");
    }

    cloudinary.config(true);
    cloudinary.config(
      CLOUDINARY_URL
        ? { secure: true }
        : {
            cloud_name: CLOUDINARY_CLOUD_NAME,
            api_key: CLOUDINARY_API_KEY,
            api_secret: CLOUDINARY_API_SECRET,
            secure: true,
          },
    );
    configured = true;
  }

  return cloudinary;
}

export async function uploadPrivateAttachment(file: File, eventId: string): Promise<UploadApiResponse> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const publicId = buildAttachmentPublicId(eventId, file.name);

  return new Promise((resolve, reject) => {
    const uploadStream = getCloudinary().uploader.upload_stream(
      {
        public_id: publicId,
        folder: buildPrivateCloudinaryFolder(eventId),
        resource_type: "auto",
        type: "authenticated",
        overwrite: false,
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result) {
          reject(new Error("Cloudinary did not return an upload result."));
          return;
        }
        resolve(result);
      },
    );

    uploadStream.end(bytes);
  });
}
