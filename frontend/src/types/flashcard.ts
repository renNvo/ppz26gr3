export interface Flashcard {
  id: number;
  front: string;
  back: string;
  flashcardSetId: number;
}

export interface FlashcardPayload {
  front: string;
  back: string;
}
