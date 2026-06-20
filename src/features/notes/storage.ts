import crypto from "node:crypto";

import { prisma } from "@/lib/prisma";

function getExtension(mimeType: string) {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
}

const allowedMimeTypes = ["image/png", "image/jpeg", "image/webp"] as const;
const allowedExtensions = [".png", ".jpg", ".jpeg", ".webp"];

function hasAllowedExtension(fileName: string) {
  const normalized = fileName.toLowerCase();
  return allowedExtensions.some((extension) => normalized.endsWith(extension));
}

export async function validateNoteImageFile(file: File) {
  if (!allowedMimeTypes.includes(file.type as (typeof allowedMimeTypes)[number])) {
    throw new Error("Only PNG, JPG, and WebP images are supported");
  }

  if (!hasAllowedExtension(file.name)) {
    throw new Error("Image file extension does not match supported types");
  }

  if (file.size > 4 * 1024 * 1024) {
    throw new Error("Image must be smaller than 4MB");
  }

  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const isPng =
    file.type === "image/png" &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  const isJpeg =
    file.type === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    file.type === "image/webp" &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (!isPng && !isJpeg && !isWebp) {
    throw new Error("Unsupported or invalid image file");
  }
}

export async function uploadNoteImage(
  userId: string,
  file: File,
  noteId?: string | null,
) {
  await validateNoteImageFile(file);

  if (noteId) {
    const note = await prisma.note.findFirst({
      where: { id: noteId, userId },
      select: { id: true },
    });
    if (!note) throw new Error("Note not found");
  }

  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
    return uploadToCloudinary(userId, file, noteId);
  }

  if (process.env.APP_ENV === "production" || process.env.NODE_ENV === "production") {
    throw new Error("Production image storage is not configured");
  }

  return uploadToLocalDataUrl(userId, file, noteId);
}

async function uploadToLocalDataUrl(userId: string, file: File, noteId?: string | null) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const asset = await prisma.noteAsset.create({
    data: {
      userId,
      noteId: noteId || null,
      provider: "supabase",
      url: `data:${file.type};base64,${bytes.toString("base64")}`,
      publicId: null,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    },
  });

  return asset;
}

async function uploadToCloudinary(userId: string, file: File, noteId?: string | null) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary storage is not fully configured");
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = process.env.CLOUDINARY_UPLOAD_FOLDER ?? "kairos/notes";
  const publicId = `${folder}/${userId}/${crypto.randomUUID()}.${getExtension(file.type)}`;
  const signaturePayload = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(signaturePayload).digest("hex");
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("folder", folder);
  formData.append("public_id", publicId);
  formData.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: formData,
    },
  );

  if (!response.ok) {
    throw new Error("Cloudinary upload failed");
  }

  const body = (await response.json()) as {
    secure_url: string;
    public_id: string;
    original_filename?: string;
    bytes: number;
    resource_type: string;
  };

  const asset = await prisma.noteAsset.create({
    data: {
      userId,
      noteId: noteId || null,
      provider: "cloudinary",
      url: body.secure_url,
      publicId: body.public_id,
      fileName: body.original_filename,
      mimeType: file.type,
      sizeBytes: body.bytes,
    },
  });

  return asset;
}
