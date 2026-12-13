import { useEffect, useState } from "react";
import { CheckCircle2, Download, Loader2 } from "lucide-react";
import { ApiError, flashcardsApi } from "@/api";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { exportFlashcardSet, type ExportFormat } from "@/lib/exportSet";
import { cn } from "@/lib/utils";
import type { Flashcard, FlashcardSet } from "@/types";

interface ExportSetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  set: FlashcardSet | null;
  initialFlashcards?: Flashcard[];
}

const FORMAT_OPTIONS: ReadonlyArray<{
  value: ExportFormat;
  label: string;
  hint: string;
}> = [
  { value: "json", label: "JSON (.json)", hint: "Kopia zapasowa zestawu i fiszek" },
  { value: "csv", label: "CSV (.csv)", hint: "Arkusz Excel / Google Sheets" },
];

export function ExportSetDialog({
  open,
  onOpenChange,
  set,
  initialFlashcards,
}: ExportSetDialogProps) {
  const [format, setFormat] = useState<ExportFormat>("json");
  const [loadedCards, setLoadedCards] = useState<Flashcard[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);

  const flashcards = initialFlashcards ?? loadedCards;

  useEffect(() => {
    setDownloadedFile(null);
    setError(null);
  }, [open, set?.id, format]);

  useEffect(() => {
    if (!open || !set || initialFlashcards !== undefined) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    flashcardsApi
      .getAll(set.id)
      .then((cards) => {
        if (!cancelled) setLoadedCards(cards);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Nie udało się pobrać fiszek do eksportu."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, set, initialFlashcards]);

  function handleDownload() {
    if (!set || isLoading || error) return;
    setDownloadedFile(exportFlashcardSet(set, flashcards, format));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Eksportuj zestaw do pliku</DialogTitle>
          <DialogDescription>
            Zapisz lokalną kopię zestawu wraz z fiszkami (przód i tył).
          </DialogDescription>
        </DialogHeader>

        {set && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{set.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {set.description || "Brak opisu zestawu"}
                </p>
              </div>
              {!isLoading && !error && (
                <Badge variant="secondary">{flashcards.length} fiszek</Badge>
              )}
            </div>

            {isLoading ? (
              <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                <span>Pobieranie fiszek...</span>
              </div>
            ) : error ? (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : (
              <>
                {flashcards.length === 0 && (
                  <Alert>
                    <AlertDescription>
                      Zestaw nie ma jeszcze fiszek — plik będzie zawierał tylko dane zestawu.
                    </AlertDescription>
                  </Alert>
                )}

                <div role="radiogroup" aria-label="Format eksportu" className="grid gap-2 sm:grid-cols-2">
                  {FORMAT_OPTIONS.map((opt) => {
                    const selected = format === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setFormat(opt.value)}
                        className={cn(
                          "cursor-pointer rounded-lg border p-3 text-left transition-colors",
                          selected
                            ? "border-primary bg-primary/8 ring-1 ring-primary"
                            : "bg-card hover:bg-accent/50"
                        )}
                      >
                        <p className="text-sm font-semibold">{opt.label}</p>
                        <p className="text-xs text-muted-foreground">{opt.hint}</p>
                      </button>
                    );
                  })}
                </div>

                {downloadedFile && (
                  <Alert>
                    <CheckCircle2 className="text-primary" />
                    <AlertDescription>
                      Pobrano plik <span className="font-mono font-medium">{downloadedFile}</span>.
                    </AlertDescription>
                  </Alert>
                )}
              </>
            )}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Zamknij
          </Button>
          <Button
            type="button"
            onClick={handleDownload}
            disabled={!set || isLoading || Boolean(error)}
          >
            <Download className="size-4" />
            <span>Pobierz plik</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
