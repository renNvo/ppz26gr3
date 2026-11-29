import { useState } from "react";
import { FlashcardForm } from "@/components/flashcards/FlashcardForm";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Flashcard, FlashcardPayload } from "@/types/flashcard";
import type { FlashcardSet } from "@/types/flashcardSet";

interface FlashcardFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  sets?: FlashcardSet[];
  defaultSetId?: number | null;
  initialFlashcard?: Flashcard | null;
  onSubmit: (setId: number, payload: FlashcardPayload) => Promise<void>;
}

export function FlashcardFormDialog({
  open,
  onOpenChange,
  mode,
  sets = [],
  defaultSetId = null,
  initialFlashcard = null,
  onSubmit,
}: FlashcardFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = mode === "edit";

  function handleOpenChange(nextOpen: boolean) {
    if (!isSubmitting) {
      onOpenChange(nextOpen);
    }
  }

  async function handleFormSubmit(setId: number, payload: FlashcardPayload) {
    await onSubmit(setId, payload);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Edytuj fiszkę" : "Dodaj nową fiszkę"}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Zaktualizuj treść przodu lub tyłu wybranej fiszki."
              : "Wpisz treść przodu i tyłu fiszki oraz wybierz zestaw, do którego ma zostać przypisana."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <FlashcardForm
            sets={sets}
            defaultSetId={
              isEditMode
                ? initialFlashcard?.flashcardSetId ?? defaultSetId
                : defaultSetId
            }
            showSetSelector={!isEditMode}
            initialValues={
              isEditMode && initialFlashcard
                ? {
                    front: initialFlashcard.front,
                    back: initialFlashcard.back,
                  }
                : undefined
            }
            submitLabel={isEditMode ? "Zapisz zmiany" : "Dodaj fiszkę"}
            onSubmit={handleFormSubmit}
            onCancel={() => handleOpenChange(false)}
            onSubmittingChange={setIsSubmitting}
            autoFocusFront
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
