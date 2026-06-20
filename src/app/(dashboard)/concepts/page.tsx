import { KnowledgeRadar } from "@/features/concepts/knowledge-radar";
import { getKnowledgeRadar } from "@/features/concepts/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { serializeForClient } from "@/lib/serialize";

export default async function ConceptsPage() {
  const userId = await getOptionalCurrentUserId("Concepts page");
  const concepts = userId ? await getKnowledgeRadar(userId) : [];

  return <KnowledgeRadar concepts={serializeForClient(concepts)} />;
}
