import { buildUntrustedContext } from "@/features/ai/utils/sanitize-ai-input";

export function buildChatContext(input: {
  context?: string;
  notes?: string;
  userLevel?: string;
  mode?: string;
}) {
  return buildUntrustedContext([
    input.userLevel ? `User level: ${input.userLevel}` : undefined,
    input.mode ? `Mode: ${input.mode}` : undefined,
    input.context ? `Context:\n${input.context}` : undefined,
    input.notes ? `Student notes:\n${input.notes}` : undefined,
  ]);
}
