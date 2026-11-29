import type { FlashcardPayload } from "@/types/flashcard";
import type { FlashcardSetPayload } from "@/types/flashcardSet";

export const FLASHCARD_SET_NAME_MAX_LENGTH = 255;
export const FLASHCARD_SET_DESCRIPTION_MAX_LENGTH = 1000;
export const FLASHCARD_FRONT_MAX_LENGTH = 2000;
export const FLASHCARD_BACK_MAX_LENGTH = 2000;

export interface RegisterFormValues {
  username: string;
  password: string;
  confirmPassword: string;
}

export type RegisterFieldErrors = Partial<
  Record<keyof RegisterFormValues, string>
>;

export interface LoginFormValues {
  username: string;
  password: string;
}

export type LoginFieldErrors = Partial<Record<keyof LoginFormValues, string>>;

export function validateRegisterForm(
  values: RegisterFormValues
): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {};

  const username = values.username.trim();
  if (!username) {
    errors.username = "Nazwa użytkownika jest wymagana.";
  } else if (username.length < 3) {
    errors.username = "Nazwa użytkownika musi mieć co najmniej 3 znaki.";
  }

  if (!values.password) {
    errors.password = "Hasło jest wymagane.";
  } else if (values.password.length < 8) {
    errors.password = "Hasło musi mieć co najmniej 8 znaków.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Potwierdzenie hasła jest wymagane.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Hasła nie są identyczne.";
  }

  return errors;
}

export function validateLoginForm(values: LoginFormValues): LoginFieldErrors {
  const errors: LoginFieldErrors = {};

  if (!values.username.trim()) {
    errors.username = "Podaj nazwę użytkownika.";
  }

  if (!values.password) {
    errors.password = "Podaj hasło.";
  }

  return errors;
}

export interface FlashcardSetFormValues {
  name: string;
  description: string;
}

export type FlashcardSetFieldErrors = Partial<
  Record<keyof FlashcardSetFormValues, string>
>;

export function validateFlashcardSetForm(
  values: FlashcardSetFormValues
): FlashcardSetFieldErrors {
  const errors: FlashcardSetFieldErrors = {};

  const trimmedName = values.name.trim();
  if (!trimmedName) {
    errors.name = "Nazwa zestawu nie może być pusta.";
  } else if (trimmedName.length > FLASHCARD_SET_NAME_MAX_LENGTH) {
    errors.name = `Nazwa zestawu może mieć maksymalnie ${FLASHCARD_SET_NAME_MAX_LENGTH} znaków.`;
  }

  const trimmedDescription = values.description.trim();
  if (trimmedDescription.length > FLASHCARD_SET_DESCRIPTION_MAX_LENGTH) {
    errors.description = `Opis zestawu może mieć maksymalnie ${FLASHCARD_SET_DESCRIPTION_MAX_LENGTH} znaków.`;
  }

  return errors;
}

export function normalizeFlashcardSetPayload(
  values: FlashcardSetFormValues
): FlashcardSetPayload {
  const trimmedDescription = values.description.trim();
  return {
    name: values.name.trim(),
    description: trimmedDescription || null,
  };
}

export interface FlashcardFormValues {
  setId: string;
  front: string;
  back: string;
}

export type FlashcardFieldErrors = Partial<
  Record<keyof FlashcardFormValues, string>
>;

export function validateFlashcardForm(
  values: FlashcardFormValues,
  options?: { requireSet?: boolean }
): FlashcardFieldErrors {
  const errors: FlashcardFieldErrors = {};
  const requireSet = options?.requireSet ?? true;

  if (requireSet) {
    if (
      !values.setId ||
      !/^\d+$/.test(values.setId) ||
      Number(values.setId) <= 0
    ) {
      errors.setId = "Wybierz zestaw, do którego chcesz przypisać fiszkę.";
    }
  }

  const trimmedFront = values.front.trim();
  if (!trimmedFront) {
    errors.front = "Przód fiszki nie może być pusty.";
  } else if (trimmedFront.length > FLASHCARD_FRONT_MAX_LENGTH) {
    errors.front = `Przód fiszki może mieć maksymalnie ${FLASHCARD_FRONT_MAX_LENGTH} znaków.`;
  }

  const trimmedBack = values.back.trim();
  if (!trimmedBack) {
    errors.back = "Tył fiszki nie może być pusty.";
  } else if (trimmedBack.length > FLASHCARD_BACK_MAX_LENGTH) {
    errors.back = `Tył fiszki może mieć maksymalnie ${FLASHCARD_BACK_MAX_LENGTH} znaków.`;
  }

  return errors;
}

export function normalizeFlashcardPayload(
  values: Pick<FlashcardFormValues, "front" | "back">
): FlashcardPayload {
  return {
    front: values.front.trim(),
    back: values.back.trim(),
  };
}
