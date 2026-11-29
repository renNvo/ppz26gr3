import { useEffect, useState } from "react";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import type { Flashcard } from "@/types/flashcard";

interface DeleteFlashcardDialogProps {
  flashcard: Flashcard | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (flashcard: Flashcard) => Promise<void>;
}

function getPreview(text: string, maxLength = 80): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1)}…`;
}

export function DeleteFlashcardDialog({
  flashcard,
  open,
  onOpenChange,
  onConfirm,
}: DeleteFlashcardDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDeleteError(null);
    }
  }, [open, flashcard]);

  function handleOpenChange(nextOpen: boolean) {
    if (!isDeleting) {
      onOpenChange(nextOpen);
    }
  }

  async function handleConfirm() {
    if (!flashcard) return;

    setDeleteError(null);
    setIsDeleting(true);

    try {
      await onConfirm(flashcard);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        setDeleteError(error.message);
      } else {
        setDeleteError("Wystąpił nieoczekiwany błąd podczas usuwania fiszki.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Usunąć fiszkę?</AlertDialogTitle>
          <AlertDialogDescription>
            Czy na pewno chcesz usunąć fiszkę{" "}
            <span className="font-semibold text-foreground">
              „{getPreview(flashcard?.front ?? "")}”
            </span>
            ? Tej operacji nie można cofnąć.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {deleteError && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{deleteError}</AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Anuluj</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
            <span>{isDeleting ? "Usuwanie..." : "Usuń fiszkę"}</span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
