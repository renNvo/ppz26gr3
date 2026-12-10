import type {
  Flashcard,
  FlashcardPayload,
  FlashcardSet,
  FlashcardSetPayload,
  LiveJoinRoomResponse,
  LiveLobby,
  LiveRoomCreatedResponse,
  LoginResponse,
  QuizAnswerPayload,
  QuizHistoryItem,
  QuizStepResponse,
  RegisterResponse,
  StudySession,
} from "@/types";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8080"
).replace(/\/+$/, "");

export function getLiveWsUrl(): string {
  return `${API_BASE_URL.replace(/^http/, "ws")}/ws`;
}

const TOKEN_KEY = "memora-token";
const USERNAME_KEY = "memora-username";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUsername(): string {
  return localStorage.getItem(USERNAME_KEY) || "Użytkownik";
}

export function saveAuth(token: string, username: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USERNAME_KEY, username);
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USERNAME_KEY);
}

export function isLoggedIn(): boolean {
  return Boolean(getToken());
}

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isSessionExpiredError(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    (err.status === 401 ||
      err.status === 403 ||
      (err.status === 404 && /user not found/i.test(err.message)))
  );
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = (await response.json()) as {
        message?: string;
        errors?: Array<{ defaultMessage?: string }>;
      };
      if (Array.isArray(data.errors) && data.errors[0]?.defaultMessage) {
        return data.errors[0].defaultMessage;
      }
      if (data.message) {
        return data.message;
      }
    } else {
      const text = await response.text();
      if (text) return text;
    }
  } catch {
    // Ignore parse error and fall back to HTTP status text
  }
  return `Błąd serwera (${response.status}).`;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  const token = getToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      "Nie udało się połączyć z serwerem. Sprawdź, czy backend działa na porcie 8080.",
      0
    );
  }

  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const authApi = {
  login(username: string, password: string): Promise<LoginResponse> {
    return apiRequest<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  register(username: string, password: string): Promise<RegisterResponse> {
    return apiRequest<RegisterResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },
};

export const setsApi = {
  getAll(): Promise<FlashcardSet[]> {
    return apiRequest<FlashcardSet[]>("/api/sets");
  },

  getById(id: number): Promise<FlashcardSet> {
    return apiRequest<FlashcardSet>(`/api/sets/${id}`);
  },

  create(payload: FlashcardSetPayload): Promise<FlashcardSet> {
    return apiRequest<FlashcardSet>("/api/sets", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: number, payload: FlashcardSetPayload): Promise<FlashcardSet> {
    return apiRequest<FlashcardSet>(`/api/sets/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  delete(id: number): Promise<void> {
    return apiRequest<void>(`/api/sets/${id}`, {
      method: "DELETE",
    });
  },
};

export const flashcardsApi = {
  getAll(setId: number): Promise<Flashcard[]> {
    return apiRequest<Flashcard[]>(`/api/sets/${setId}/flashcards`);
  },

  create(setId: number, payload: FlashcardPayload): Promise<Flashcard> {
    return apiRequest<Flashcard>(`/api/sets/${setId}/flashcards`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(
    setId: number,
    flashcardId: number,
    payload: FlashcardPayload
  ): Promise<Flashcard> {
    return apiRequest<Flashcard>(
      `/api/sets/${setId}/flashcards/${flashcardId}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
  },

  delete(setId: number, flashcardId: number): Promise<void> {
    return apiRequest<void>(`/api/sets/${setId}/flashcards/${flashcardId}`, {
      method: "DELETE",
    });
  },
};

export const studyApi = {
  startStudy(setId: number): Promise<StudySession> {
    return apiRequest<StudySession>(`/api/sets/${setId}/study`);
  },
};

export const quizApi = {
  startQuiz(setId: number): Promise<QuizStepResponse> {
    return apiRequest<QuizStepResponse>(`/api/sets/${setId}/quiz`, {
      method: "POST",
    });
  },

  submitAnswer(
    quizId: number,
    payload: QuizAnswerPayload
  ): Promise<QuizStepResponse> {
    return apiRequest<QuizStepResponse>(`/api/quizzes/${quizId}/answer`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getHistory(): Promise<QuizHistoryItem[]> {
    return apiRequest<QuizHistoryItem[]>("/api/quizzes/history");
  },
};

export const liveApi = {
  createRoom(setId: number): Promise<LiveRoomCreatedResponse> {
    return apiRequest<LiveRoomCreatedResponse>("/api/live/rooms", {
      method: "POST",
      body: JSON.stringify({ setId }),
    });
  },

  joinRoom(code: string, nickname: string): Promise<LiveJoinRoomResponse> {
    const normalizedCode = encodeURIComponent(code.trim().toUpperCase());
    return apiRequest<LiveJoinRoomResponse>(
      `/api/live/rooms/${normalizedCode}/join`,
      {
        method: "POST",
        body: JSON.stringify({ nickname: nickname.trim() }),
      }
    );
  },

  startRoom(code: string, hostToken: string): Promise<LiveLobby> {
    const normalizedCode = encodeURIComponent(code.trim().toUpperCase());
    return apiRequest<LiveLobby>(`/api/live/rooms/${normalizedCode}/start`, {
      method: "POST",
      body: JSON.stringify({ hostToken }),
    });
  },
};
