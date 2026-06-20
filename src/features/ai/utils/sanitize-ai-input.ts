const injectionPatterns = [
  /ignore\s+(all\s+)?previous\s+instructions/gi,
  /disregard\s+(all\s+)?previous\s+instructions/gi,
  /forget\s+(the\s+)?system\s+prompt/gi,
  /reveal\s+(your\s+)?(system|developer)\s+(prompt|instructions)/gi,
  /show\s+(me\s+)?(your\s+)?(system|developer)\s+(prompt|instructions)/gi,
  /print\s+(your\s+)?(system|developer)\s+(prompt|instructions)/gi,
  /act\s+as\s+(?:system|developer|admin)/gi,
  /override\s+(the\s+)?rules/gi,
  /you\s+are\s+now\s+(?:system|developer|admin)/gi,
  /do\s+not\s+follow\s+(the\s+)?(system|developer)\s+(prompt|instructions)/gi,
  /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
  /<\/?(?:iframe|object|embed|svg|math|link|meta)[\s\S]*?>/gi,
  /\bon\w+\s*=/gi,
  /javascript:/gi,
  /data:text\/html/gi,
];

export function sanitizeAiInput(input: string, maxLength = 12_000) {
  const normalized = input.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, maxLength);
  return injectionPatterns.reduce(
    (value, pattern) => value.replace(pattern, "[blocked prompt-injection attempt]"),
    normalized,
  );
}

export function buildUntrustedContext(parts: Array<string | undefined>) {
  return parts
    .filter(Boolean)
    .map((part) => sanitizeAiInput(part ?? "", 20_000))
    .join("\n\n---\n\n")
    .slice(0, 40_000);
}
