import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import {
  FLASHCARD_BACK_MAX_LENGTH,
  FLASHCARD_FRONT_MAX_LENGTH,
  normalizeFlashcardPayload,
  validateFlashcardForm,
  type FlashcardFieldErrors,
  type FlashcardFormValues,
} from "@/lib/validation";
import type { FlashcardPayload } from "@/types/flashcard";
import type { FlashcardSet } from "@/types/flashcardSet";

interface FlashcardFormProps {
  sets?: FlashcardSet[];
  defaultSetId?: number | null;
  showSetSelector?: boolean;
  initialValues?: {
    front: string;
    back: string;
  };
  submitLabel: string;
  onSubmit: (setId: number, payload: FlashcardPayload) => Promise<void>;
  onCancel?: () => void;
  onSubmittingChange?: (submitting: boolean) => void;
  resetOnSuccess?: boolean;
  layout?: "stacked" | "two-column";
  autoFocusFront?: boolean;
}

function resolveInitialSetId(
  sets: FlashcardSet[],
  defaultSetId?: number | null
): string {
  if (
    defaultSetId &&
    (sets.length === 0 || sets.some((set) => set.id === defaultSetId))
  ) {
    return String(defaultSetId);
  }
  return sets[0] ? String(sets[0].id) : "";
}

export function FlashcardForm({
  sets = [],
  defaultSetId = null,
  showSetSelector = true,
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
  onSubmittingChange,
  resetOnSuccess = false,
  layout = "stacked",
  autoFocusFront = false,
}: FlashcardFormProps) {
  const setSelectId = useId();
  const frontId = useId();
  const backId = useId();
  const frontTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [values, setValues] = useState<FlashcardFormValues>(() => ({
    setId: resolveInitialSetId(sets, defaultSetId),
    front: initialValues?.front ?? "",
    back: initialValues?.back ?? "",
  }));
  const [fieldErrors, setFieldErrors] = useState<FlashcardFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setValues((prev) => {
      const currentIsValid =
        prev.setId !== "" &&
        (sets.length === 0 || sets.some((set) => String(set.id) === prev.setId));

      if (currentIsValid) {
        return prev;
      }

      const nextSetId = resolveInitialSetId(sets, defaultSetId);
      if (nextSetId === prev.setId) {
        return prev;
      }

      return { ...prev, setId: nextSetId };
    });
  }, [sets, defaultSetId]);

  useEffect(() => {
    if (!initialValues) return;
    setValues((prev) => ({
      ...prev,
      front: initialValues.front,
      back: initialValues.back,
    }));
    setFieldErrors({});
    setSubmitError(null);
  }, [initialValues]);

  function updateField<K extends keyof FlashcardFormValues>(
    field: K,
    value: FlashcardFormValues[K]
  ) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  }

  function updateSubmitting(nextSubmitting: boolean) {
    setIsSubmitting(nextSubmitting);
    onSubmittingChange?.(nextSubmitting);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const validationErrors = validateFlashcardForm(values, {
      requireSet: showSetSelector,
    });
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    const resolvedSetId = showSetSelector
      ? Number(values.setId)
      : defaultSetId ?? Number(values.setId || 0);

    setFieldErrors({});
    updateSubmitting(true);

    try {
      await onSubmit(resolvedSetId, normalizeFlashcardPayload(values));
      if (resetOnSuccess) {
        setValues((prev) => ({
          ...prev,
          front: "",
          back: "",
        }));
        frontTextareaRef.current?.focus();
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (
          error.fieldErrors &&
          (error.fieldErrors.front || error.fieldErrors.back)
        ) {
          setFieldErrors({
            front: error.fieldErrors.front,
            back: error.fieldErrors.back,
          });
        } else {
          setSubmitError(error.message);
        }
      } else {
        setSubmitError(
          "Wystąpił nieoczekiwany błąd podczas zapisywania fiszki."
        );
      }
    } finally {
      updateSubmitting(false);
    }
  }

  const setErrorId = fieldErrors.setId ? `${setSelectId}-error` : undefined;
  const frontErrorId = fieldErrors.front ? `${frontId}-error` : undefined;
  const backErrorId = fieldErrors.back ? `${backId}-error` : undefined;

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {submitError && (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      )}

      {showSetSelector && (
        <div className="grid gap-1.5">
          <Label htmlFor={setSelectId}>Zestaw fiszek</Label>
          <Select
            value={values.setId || undefined}
            onValueChange={(nextValue) => updateField("setId", nextValue)}
            disabled={isSubmitting || sets.length === 0}
          >
            <SelectTrigger
              id={setSelectId}
              className="w-full"
              aria-invalid={Boolean(fieldErrors.setId)}
              aria-describedby={setErrorId}
            >
              <SelectValue placeholder="Wybierz zestaw..." />
            </SelectTrigger>
            <SelectContent>
              {sets.map((set) => (
                <SelectItem key={set.id} value={String(set.id)}>
                  {set.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldErrors.setId && (
            <p
              id={setErrorId}
              role="alert"
              className="text-sm font-medium text-destructive"
            >
              {fieldErrors.setId}
            </p>
          )}
        </div>
      )}

      <div
        className={
          layout === "two-column"
            ? "grid gap-4 md:grid-cols-2"
            : "grid gap-4"
        }
      >
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={frontId}>Przód fiszki</Label>
            <span className="text-xs text-muted-foreground">
              {values.front.trim().length}/{FLASHCARD_FRONT_MAX_LENGTH}
            </span>
          </div>
          <Textarea
            ref={frontTextareaRef}
            id={frontId}
            name="front"
            rows={4}
            placeholder="Wpisz pytanie, pojęcie lub słówko..."
            value={values.front}
            onChange={(e) => updateField("front", e.target.value)}
            aria-invalid={Boolean(fieldErrors.front)}
            aria-describedby={frontErrorId}
            disabled={isSubmitting}
            autoFocus={autoFocusFront}
            required
          />
          {fieldErrors.front && (
            <p
              id={frontErrorId}
              role="alert"
              className="text-sm font-medium text-destructive"
            >
              {fieldErrors.front}
            </p>
          )}
        </div>

        <div className="grid gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={backId}>Tył fiszki</Label>
            <span className="text-xs text-muted-foreground">
              {values.back.trim().length}/{FLASHCARD_BACK_MAX_LENGTH}
            </span>
          </div>
          <Textarea
            id={backId}
            name="back"
            rows={4}
            placeholder="Wpisz odpowiedź, definicję lub tłumaczenie..."
            value={values.back}
            onChange={(e) => updateField("back", e.target.value)}
            aria-invalid={Boolean(fieldErrors.back)}
            aria-describedby={backErrorId}
            disabled={isSubmitting}
            required
          />
          {fieldErrors.back && (
            <p
              id={backErrorId}
              role="alert"
              className="text-sm font-medium text-destructive"
            >
              {fieldErrors.back}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Anuluj
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          <span>{isSubmitting ? "Zapisywanie..." : submitLabel}</span>
        </Button>
      </div>
    </form>
  );
}
