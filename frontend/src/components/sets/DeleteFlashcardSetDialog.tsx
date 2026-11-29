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
import type { FlashcardSet } from "@/types/flashcardSet";

interface DeleteFlashcardSetDialogProps {
  set: FlashcardSet | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (set: FlashcardSet) => Promise<void>;
}

export function DeleteFlashcardSetDialog({
  set,
  open,
  onOpenChange,
  onConfirm,
}: DeleteFlashcardSetDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDeleteError(null);
    }
  }, [open, set]);

  function handleOpenChange(nextOpen: boolean) {
    if (!isDeleting) {
      onOpenChange(nextOpen);
    }
  }

  async function handleConfirm() {
    if (!set) return;

    setDeleteError(null);
    setIsDeleting(true);

    try {
      await onConfirm(set);
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        setDeleteError(error.message);
      } else {
        setDeleteError("Wystąpił nieoczekiwany błąd podczas usuwania zestawu.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Usunąć zestaw fiszek?</AlertDialogTitle>
          <AlertDialogDescription>
            Czy na pewno chcesz usunąć zestaw{" "}
            <span className="font-semibold text-foreground">
              „{set?.name ?? ""}”
            </span>
            ? Wszystkie fiszki należące do tego zestawu również zostaną trwale
            usunięte. Tej operacji nie można cofnąć.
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
            <span>{isDeleting ? "Usuwanie..." : "Usuń zestaw"}</span>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
