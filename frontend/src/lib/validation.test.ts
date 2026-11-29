import { describe, expect, it } from "vitest";
import {
  FLASHCARD_BACK_MAX_LENGTH,
  FLASHCARD_FRONT_MAX_LENGTH,
  FLASHCARD_SET_DESCRIPTION_MAX_LENGTH,
  FLASHCARD_SET_NAME_MAX_LENGTH,
  normalizeFlashcardPayload,
  normalizeFlashcardSetPayload,
  validateFlashcardForm,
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

describe("validateFlashcardForm", () => {
  it("requires set, front, and back when requireSet is enabled", () => {
    expect(
      validateFlashcardForm({ setId: "", front: "", back: "" })
    ).toEqual({
      setId: "Wybierz zestaw, do którego chcesz przypisać fiszkę.",
      front: "Przód fiszki nie może być pusty.",
      back: "Tył fiszki nie może być pusty.",
    });

    expect(
      validateFlashcardForm({ setId: "1", front: "   \n\t ", back: "   " })
    ).toEqual({
      front: "Przód fiszki nie może być pusty.",
      back: "Tył fiszki nie może być pusty.",
    });
  });

  it("allows empty setId when requireSet is false", () => {
    expect(
      validateFlashcardForm(
        { setId: "", front: "Pytanie", back: "Odpowiedź" },
        { requireSet: false }
      )
    ).toEqual({});
  });

  it("accepts values at max length and rejects exceeding max length", () => {
    const validFront = "a".repeat(FLASHCARD_FRONT_MAX_LENGTH);
    const validBack = "b".repeat(FLASHCARD_BACK_MAX_LENGTH);

    expect(
      validateFlashcardForm({
        setId: "2",
        front: validFront,
        back: validBack,
      })
    ).toEqual({});

    expect(
      validateFlashcardForm({
        setId: "2",
        front: ` ${"a".repeat(FLASHCARD_FRONT_MAX_LENGTH + 1)} `,
        back: ` ${"b".repeat(FLASHCARD_BACK_MAX_LENGTH + 1)} `,
      })
    ).toEqual({
      front: `Przód fiszki może mieć maksymalnie ${FLASHCARD_FRONT_MAX_LENGTH} znaków.`,
      back: `Tył fiszki może mieć maksymalnie ${FLASHCARD_BACK_MAX_LENGTH} znaków.`,
    });
  });
});

describe("normalizeFlashcardPayload", () => {
  it("trims front and back", () => {
    expect(
      normalizeFlashcardPayload({
        front: "  to go  ",
        back: "  iść / jechać  ",
      })
    ).toEqual({
      front: "to go",
      back: "iść / jechać",
    });
  });
});
