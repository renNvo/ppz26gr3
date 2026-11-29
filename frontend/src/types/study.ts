export interface StudyFlashcard {
  id: number;
  front: string;
  back: string;
  currentIndex: number;
  totalFlashcards: number;
}

export interface StudySession {
  setId: number;
  setName: string;
  totalFlashcards: number;
  flashcards: StudyFlashcard[];
}
