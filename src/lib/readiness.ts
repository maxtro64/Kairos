export function checkStorageConfig(values: NodeJS.ProcessEnv = process.env) {
  return Boolean(
    values.CLOUDINARY_CLOUD_NAME && values.CLOUDINARY_API_KEY && values.CLOUDINARY_API_SECRET,
  );
}

export function checkAiConfig(values: NodeJS.ProcessEnv = process.env) {
  return Boolean(values.GEMINI_API_KEY && values.GEMINI_CHAT_MODEL);
}
