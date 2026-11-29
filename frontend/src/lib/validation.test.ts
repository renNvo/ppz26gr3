import { describe, expect, it } from "vitest";
import {
  FLASHCARD_SET_DESCRIPTION_MAX_LENGTH,
  FLASHCARD_SET_NAME_MAX_LENGTH,
  normalizeFlashcardSetPayload,
  validateFlashcardSetForm,
} from "@/lib/validation";

describe("validateFlashcardSetForm", () => {
  it("returns error when name is empty or whitespace only", () => {
    expect(validateFlashcardSetForm({ name: "", description: "" })).toEqual({
      name: "Nazwa zestawu nie może być pusta.",
    });

    expect(validateFlashcardSetForm({ name: "   \t\n ", description: "Opis" })).toEqual({
      name: "Nazwa zestawu nie może być pusta.",
    });
  });

  it("accepts valid name at max length and valid description", () => {
    const validName = "a".repeat(FLASHCARD_SET_NAME_MAX_LENGTH);
    const validDescription = "b".repeat(FLASHCARD_SET_DESCRIPTION_MAX_LENGTH);

    expect(
      validateFlashcardSetForm({
        name: validName,
        description: validDescription,
      })
    ).toEqual({});
  });

  it("returns errors when name or description exceed max length", () => {
    const tooLongName = "a".repeat(FLASHCARD_SET_NAME_MAX_LENGTH + 1);
    const tooLongDescription = "b".repeat(FLASHCARD_SET_DESCRIPTION_MAX_LENGTH + 1);

    expect(
      validateFlashcardSetForm({
        name: `  ${tooLongName}  `,
        description: `  ${tooLongDescription}  `,
      })
    ).toEqual({
      name: `Nazwa zestawu może mieć maksymalnie ${FLASHCARD_SET_NAME_MAX_LENGTH} znaków.`,
      description: `Opis zestawu może mieć maksymalnie ${FLASHCARD_SET_DESCRIPTION_MAX_LENGTH} znaków.`,
    });
  });
});

describe("normalizeFlashcardSetPayload", () => {
  it("trims name and converts blank description to null", () => {
    expect(
      normalizeFlashcardSetPayload({
        name: "  Angielski B2  ",
        description: "   ",
      })
    ).toEqual({
      name: "Angielski B2",
      description: null,
    });
  });

  it("trims non-empty description", () => {
    expect(
      normalizeFlashcardSetPayload({
        name: "  Biologia  ",
        description: "  Komórka i tkanki  ",
      })
    ).toEqual({
      name: "Biologia",
      description: "Komórka i tkanki",
    });
  });
});
