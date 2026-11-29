export interface FlashcardSet {
  id: number;
  name: string;
  description: string | null;
}

export interface FlashcardSetPayload {
  name: string;
  description: string | null;
}
