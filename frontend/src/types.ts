export interface LoginResponse {
  token: string;
}

export interface RegisterResponse {
  id: number;
  username: string;
  token: string;
  message: string;
}

export interface FlashcardSet {
  id: number;
  name: string;
  description: string | null;
}

export interface FlashcardSetPayload {
  name: string;
  description: string | null;
}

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

export interface QuizOption {
  id: number;
  text: string;
}

export interface QuizQuestion {
  questionNumber: number;
  totalQuestions: number;
  question: string;
  options: QuizOption[];
}

export interface QuizQuestionResult {
  question: string;
  selectedAnswer: string;
  correctAnswer: string;
  correct: boolean;
}

export interface QuizResult {
  setId: number;
  setName: string;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  pointsEarned: number;
  maxPoints: number;
  scorePercent: number;
  results: QuizQuestionResult[];
}

export interface QuizStepResponse {
  quizId: number;
  finished: boolean;
  question: QuizQuestion | null;
  result: QuizResult | null;
}

export interface QuizAnswerPayload {
  questionNumber: number;
  optionId: number;
}

export interface QuizHistoryItem {
  quizId: number;
  setName: string;
  completedAt: string;
  pointsEarned: number;
  maxPoints: number;
  scorePercent: number;
}
