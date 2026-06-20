import { Document, Image, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";

import type { LearningReport, ReportNote } from "@/features/reports/service";

type TipTapNode = {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
};

const styles = StyleSheet.create({
  page: {
    padding: 36,
    backgroundColor: "#f7f7f7",
    color: "#111111",
    fontFamily: "Helvetica",
  },
  eyebrow: {
    fontSize: 8,
    textTransform: "uppercase",
    letterSpacing: 2.4,
    color: "#555555",
  },
  title: {
    marginTop: 10,
    fontSize: 28,
    fontWeight: 700,
  },
  subtitle: {
    marginTop: 8,
    fontSize: 10,
    color: "#555555",
  },
  section: {
    marginTop: 22,
    padding: 14,
    border: "1 solid #d7d7d7",
    backgroundColor: "#ffffff",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 700,
    marginBottom: 10,
  },
  grid: {
    flexDirection: "row",
    gap: 8,
  },
  metric: {
    flexGrow: 1,
    padding: 10,
    border: "1 solid #e5e5e5",
  },
  metricLabel: {
    fontSize: 7,
    color: "#666666",
    textTransform: "uppercase",
    letterSpacing: 1.4,
  },
  metricValue: {
    marginTop: 6,
    fontSize: 18,
    fontWeight: 700,
  },
  note: {
    marginTop: 14,
    paddingTop: 12,
    borderTop: "1 solid #e7e7e7",
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: 700,
  },
  path: {
    marginTop: 4,
    fontSize: 8,
    color: "#666666",
  },
  paragraph: {
    marginTop: 8,
    fontSize: 10,
    lineHeight: 1.45,
  },
  code: {
    marginTop: 8,
    padding: 8,
    fontFamily: "Courier",
    fontSize: 8,
    backgroundColor: "#efefef",
    color: "#111111",
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    border: "1 solid #dddddd",
    fontSize: 8,
    color: "#333333",
  },
  image: {
    marginTop: 8,
    width: 220,
    maxHeight: 160,
    objectFit: "contain",
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#777777",
  },
});

function flattenText(node: TipTapNode): string {
  if (node.text) return node.text;
  return node.content?.map(flattenText).join("") ?? "";
}

function extractBlocks(contentJson: unknown) {
  const root = contentJson as TipTapNode;
  const nodes = root?.content ?? [];
  return nodes
    .map((node) => {
      const text = flattenText(node).trim();
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : null;
      return { type: node.type ?? "paragraph", text, src };
    })
    .filter((block) => block.text || block.src);
}

async function streamToBuffer(stream: NodeJS.ReadableStream) {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function renderLearningReportPdf(report: LearningReport) {
  const stream = await pdf(<LearningReportDocument report={report} />).toBuffer();
  return streamToBuffer(stream);
}

function LearningReportDocument({ report }: { report: LearningReport }) {
  return (
    <Document title={report.title}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.eyebrow}>Kairos Learning Report</Text>
        <Text style={styles.title}>{report.title}</Text>
        <Text style={styles.subtitle}>
          {report.rangeLabel} / Generated {report.generatedAt.toLocaleDateString()}
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Learning Snapshot</Text>
          <View style={styles.grid}>
            <Metric
              label="Time invested"
              value={`${report.summary.timeInvestedMinutes}m`}
            />
            <Metric label="Sessions" value={String(report.summary.sessionCount)} />
            <Metric
              label="Avg quality"
              value={
                report.summary.averageQuality
                  ? `${report.summary.averageQuality}/5`
                  : "Not rated"
              }
            />
          </View>
          <View style={styles.tagRow}>
            {report.summary.flaggedConcepts.length ? (
              report.summary.flaggedConcepts.map((concept) => (
                <Text key={concept} style={styles.tag}>
                  #{concept}
                </Text>
              ))
            ) : (
              <Text style={styles.paragraph}>No flagged concepts in this report.</Text>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notes</Text>
          {report.notes.length ? (
            report.notes.map((note) => <NoteBlock key={note.id} note={note} />)
          ) : (
            <Text style={styles.paragraph}>
              No notes were found for this report range.
            </Text>
          )}
        </View>

        <View style={styles.footer} fixed>
          <Text>Kairos / Mastery-focused learning context</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function NoteBlock({ note }: { note: ReportNote }) {
  const blocks = extractBlocks(note.contentJson);
  const imageAssets = note.assets.filter((asset) => asset.mimeType.startsWith("image/"));

  return (
    <View style={styles.note} wrap={false}>
      <Text style={styles.noteTitle}>{note.title}</Text>
      <Text style={styles.path}>
        {note.path.goal} / {note.path.roadmap} / {note.path.task} / {note.path.subtask}
      </Text>
      <Text style={styles.path}>Updated {note.updatedAt.toLocaleDateString()}</Text>

      {blocks.length ? (
        blocks.map((block, index) => {
          if (block.type === "codeBlock") {
            return (
              <Text key={`${block.type}-${index}`} style={styles.code}>
                {block.text}
              </Text>
            );
          }
          if (block.type === "image" && block.src) {
            return (
              // eslint-disable-next-line jsx-a11y/alt-text -- React PDF Image has no alt prop.
              <Image
                key={`${block.type}-${index}`}
                src={block.src}
                style={styles.image}
              />
            );
          }
          if (block.type === "mathematics") {
            return (
              <Text key={`${block.type}-${index}`} style={styles.code}>
                {block.text}
              </Text>
            );
          }
          return (
            <Text key={`${block.type}-${index}`} style={styles.paragraph}>
              {block.text}
            </Text>
          );
        })
      ) : (
        <Text style={styles.paragraph}>
          {note.contentText || "This note does not have text content yet."}
        </Text>
      )}

      {imageAssets.map((asset) => (
        // eslint-disable-next-line jsx-a11y/alt-text -- React PDF Image has no alt prop.
        <Image key={asset.url} src={asset.url} style={styles.image} />
      ))}
    </View>
  );
}
