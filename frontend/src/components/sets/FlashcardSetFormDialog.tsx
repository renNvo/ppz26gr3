import { useEffect, useId, useState, type FormEvent } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import {
  FLASHCARD_SET_DESCRIPTION_MAX_LENGTH,
  FLASHCARD_SET_NAME_MAX_LENGTH,
  normalizeFlashcardSetPayload,
  validateFlashcardSetForm,
  type FlashcardSetFieldErrors,
  type FlashcardSetFormValues,
} from "@/lib/validation";
import type { FlashcardSet, FlashcardSetPayload } from "@/types/flashcardSet";

interface FlashcardSetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialSet?: FlashcardSet | null;
  onSubmit: (payload: FlashcardSetPayload) => Promise<void>;
}

const EMPTY_VALUES: FlashcardSetFormValues = {
  name: "",
  description: "",
};

export function FlashcardSetFormDialog({
  open,
  onOpenChange,
  mode,
  initialSet,
  onSubmit,
}: FlashcardSetFormDialogProps) {
  const nameId = useId();
  const descriptionId = useId();

  const [values, setValues] = useState<FlashcardSetFormValues>(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FlashcardSetFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (mode === "edit" && initialSet) {
      setValues({
        name: initialSet.name,
        description: initialSet.description ?? "",
      });
    } else {
      setValues(EMPTY_VALUES);
    }
    setFieldErrors({});
    setSubmitError(null);
  }, [open, mode, initialSet]);

  function updateField<K extends keyof FlashcardSetFormValues>(
    field: K,
    value: FlashcardSetFormValues[K]
  ) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!isSubmitting) {
      onOpenChange(nextOpen);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const validationErrors = validateFlashcardSetForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await onSubmit(normalizeFlashcardSetPayload(values));
      onOpenChange(false);
    } catch (error) {
      if (error instanceof ApiError) {
        if (
          error.fieldErrors &&
          (error.fieldErrors.name || error.fieldErrors.description)
        ) {
          setFieldErrors({
            name: error.fieldErrors.name,
            description: error.fieldErrors.description,
          });
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError(
          "Wystąpił nieoczekiwany błąd podczas zapisywania zestawu."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEditMode = mode === "edit";
  const nameErrorId = fieldErrors.name ? `${nameId}-error` : undefined;
  const descriptionErrorId = fieldErrors.description
    ? `${descriptionId}-error`
    : undefined;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Edytuj zestaw fiszek" : "Nowy zestaw fiszek"}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Zmień nazwę lub opis wybranego zestawu fiszek."
              : "Utwórz nowy zestaw fiszek, aby uporządkować materiał do nauki."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {submitError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={nameId}>Nazwa zestawu</Label>
              <span className="text-xs text-muted-foreground">
                {values.name.trim().length}/{FLASHCARD_SET_NAME_MAX_LENGTH}
              </span>
            </div>
            <Input
              id={nameId}
              name="name"
              placeholder="np. Angielski B2 – Czasowniki"
              value={values.name}
              onChange={(e) => updateField("name", e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={nameErrorId}
              disabled={isSubmitting}
              autoFocus
              required
            />
            {fieldErrors.name && (
              <p
                id={nameErrorId}
                role="alert"
                className="text-sm font-medium text-destructive"
              >
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={descriptionId}>Opis (opcjonalny)</Label>
              <span className="text-xs text-muted-foreground">
                {values.description.trim().length}/
                {FLASHCARD_SET_DESCRIPTION_MAX_LENGTH}
              </span>
            </div>
            <Textarea
              id={descriptionId}
              name="description"
              rows={4}
              placeholder="Krótki opis zawartości zestawu..."
              value={values.description}
              onChange={(e) => updateField("description", e.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={descriptionErrorId}
              disabled={isSubmitting}
            />
            {fieldErrors.description && (
              <p
                id={descriptionErrorId}
                role="alert"
                className="text-sm font-medium text-destructive"
              >
                {fieldErrors.description}
              </p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Anuluj
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" />}
              {isSubmitting
                ? "Zapisywanie..."
                : isEditMode
                  ? "Zapisz zmiany"
                  : "Utwórz zestaw"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
