import type { Flashcard, FlashcardSet } from "@/types";

export type ExportFormat = "json" | "csv";

const POLISH_MAP: Record<string, string> = {
  ą: "a",
  ć: "c",
  ę: "e",
  ł: "l",
  ń: "n",
  ó: "o",
  ś: "s",
  ź: "z",
  ż: "z",
};

function buildExportFilename(set: FlashcardSet, format: ExportFormat): string {
  const slug = Array.from(set.name.toLowerCase(), (ch) => POLISH_MAP[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return `memora-${slug || `zestaw-${set.id}`}.${format}`;
}

function escapeCsv(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return /[",\r\n]/.test(value) ? `"${escaped}"` : escaped;
}

function serializeSet(
  set: FlashcardSet,
  flashcards: Flashcard[],
  format: ExportFormat
): { content: string; mimeType: string } {
  if (format === "csv") {
    const header = "index,front,back,set_name,set_description";
    const rows = flashcards.map((card, index) =>
      [
        String(index + 1),
        escapeCsv(card.front),
        escapeCsv(card.back),
        escapeCsv(set.name),
        escapeCsv(set.description ?? ""),
      ].join(",")
    );
    return {
      content: `\uFEFF${[header, ...rows].join("\r\n")}\r\n`,
      mimeType: "text/csv;charset=utf-8",
    };
  }

  return {
    content: `${JSON.stringify(
      {
        set: {
          id: set.id,
          name: set.name,
          description: set.description ?? null,
        },
        exportedAt: new Date().toISOString(),
        flashcards: flashcards.map((card, index) => ({
          index: index + 1,
          front: card.front,
          back: card.back,
        })),
      },
      null,
      2
    )}\n`,
    mimeType: "application/json;charset=utf-8",
  };
}

/** Serialize a flashcard set and download it as a file in the browser. */
export function exportFlashcardSet(
  set: FlashcardSet,
  flashcards: Flashcard[],
  format: ExportFormat
): string {
  const { content, mimeType } = serializeSet(set, flashcards, format);
  const filename = buildExportFilename(set, format);
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}
