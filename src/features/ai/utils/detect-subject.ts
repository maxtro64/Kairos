import type { SubjectId } from "@/features/ai/prompts/subject-routing";

const subjectKeywords: Array<[SubjectId, RegExp]> = [
  ["web_development", /\b(react|next\.?js|node\.?js|express|component|api route|hydration|tailwind|frontend|backend)\b/i],
  ["coding", /\b(javascript|typescript|java|python|c\+\+|sql|bug|debug|code|program|function|class|runtime error)\b/i],
  ["dsa", /\b(dsa|algorithm|data structure|binary tree|graph|dynamic programming|linked list|recursion)\b/i],
  ["mathematics", /\b(derivative|integral|matrix|probability|calculus|algebra|theorem|equation|gradient)\b/i],
  ["physics", /\b(physics|force|velocity|acceleration|energy|momentum|electric|magnetic|quantum)\b/i],
  ["chemistry", /\b(chemistry|molecule|reaction|stoichiometry|organic|acid|base|compound)\b/i],
  ["biology", /\b(biology|cell|genetics|enzyme|protein|organism|evolution|photosynthesis)\b/i],
  ["computer_networks", /\b(network|tcp|udp|ip address|osi|http|dns|routing|subnet)\b/i],
  ["dbms", /\b(dbms|database|normalization|transaction|index|sql|acid|schema)\b/i],
  ["operating_systems", /\b(operating system|process|thread|deadlock|scheduler|memory management|paging)\b/i],
  ["ai_ml", /\b(machine learning|neural network|deep learning|model training|gradient descent|classification)\b/i],
  ["exam_prep", /\b(exam|test|syllabus|deadline|past paper|mock)\b/i],
  ["notes_summary", /\b(summarize|summary|pdf|large note|long note|revise my notes|from my notes)\b/i],
];

export function detectSubject(message: string, explicitSubject?: string): SubjectId {
  if (explicitSubject) {
    const normalized = explicitSubject.toLowerCase().replace(/[\s-]+/g, "_");
    const match = subjectKeywords.find(([subject]) => subject === normalized);
    if (match) return match[0];
  }

  const match = subjectKeywords.find(([, pattern]) => pattern.test(message));
  return match?.[0] ?? "general_revision";
}
