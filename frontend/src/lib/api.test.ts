import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  API_BASE_URL,
  AUTH_TOKEN_STORAGE_KEY,
  ApiError,
  flashcardSetsApi,
  flashcardsApi,
  studyApi,
} from "@/lib/api";

describe("flashcardSetsApi", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("fetches all flashcard sets with Bearer token", async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "test-jwt-token");
    const mockSets = [
      { id: 1, name: "Angielski", description: "Słówka B2" },
      { id: 2, name: "Historia", description: null },
    ];

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(mockSets), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await flashcardSetsApi.getAll();

    expect(result).toEqual(mockSets);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets`);
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer test-jwt-token");
    expect(headers.get("Accept")).toBe("application/json");
  });

  it("creates a flashcard set via POST /api/sets", async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "test-jwt-token");
    const payload = { name: "Matematyka", description: "Wzory skróconego mnożenia" };
    const created = { id: 10, ...payload };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(created), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await flashcardSetsApi.create(payload);

    expect(result).toEqual(created);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets`);
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify(payload));
  });

  it("updates a flashcard set via PUT /api/sets/:id", async () => {
    const payload = { name: "Fizyka", description: null };
    const updated = { id: 4, ...payload };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(updated), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await flashcardSetsApi.update(4, payload);

    expect(result).toEqual(updated);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets/4`);
    expect(init?.method).toBe("PUT");
    expect(init?.body).toBe(JSON.stringify(payload));
  });

  it("deletes a flashcard set via DELETE /api/sets/:id and handles 204 No Content", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 204 })
    );

    await expect(flashcardSetsApi.delete(7)).resolves.toBeUndefined();
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets/7`);
    expect(init?.method).toBe("DELETE");
  });

  it("parses Spring validation error array into ApiError.fieldErrors", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "Validation failed",
          errors: [
            { field: "name", defaultMessage: "Nazwa zestawu nie może być pusta" },
          ],
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    await expect(
      flashcardSetsApi.create({ name: "", description: null })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      message: "Validation failed",
      fieldErrors: {
        name: "Nazwa zestawu nie może być pusta",
      },
    } satisfies Partial<ApiError>);
  });
});

describe("flashcardsApi", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("fetches flashcards for a set with Bearer token", async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "test-jwt-token");
    const mockCards = [
      { id: 1, front: "apple", back: "jabłko", flashcardSetId: 3 },
      { id: 2, front: "book", back: "książka", flashcardSetId: 3 },
    ];

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(mockCards), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await flashcardsApi.getAll(3);

    expect(result).toEqual(mockCards);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets/3/flashcards`);
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer test-jwt-token");
  });

  it("creates a flashcard via POST /api/sets/:setId/flashcards", async () => {
    const payload = { front: "dog", back: "pies" };
    const created = { id: 12, ...payload, flashcardSetId: 5 };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(created), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await flashcardsApi.create(5, payload);

    expect(result).toEqual(created);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets/5/flashcards`);
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe(JSON.stringify(payload));
  });

  it("updates a flashcard via PUT /api/sets/:setId/flashcards/:flashcardId", async () => {
    const payload = { front: "cat", back: "kot" };
    const updated = { id: 9, ...payload, flashcardSetId: 5 };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(updated), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await flashcardsApi.update(5, 9, payload);

    expect(result).toEqual(updated);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets/5/flashcards/9`);
    expect(init?.method).toBe("PUT");
    expect(init?.body).toBe(JSON.stringify(payload));
  });

  it("deletes a flashcard via DELETE /api/sets/:setId/flashcards/:flashcardId", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 204 })
    );

    await expect(flashcardsApi.delete(5, 9)).resolves.toBeUndefined();
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets/5/flashcards/9`);
    expect(init?.method).toBe("DELETE");
  });

  it("parses validation fieldErrors for front and back", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "Validation failed",
          errors: [
            { field: "front", defaultMessage: "Przód fiszki nie może być pusty" },
            { field: "back", defaultMessage: "Tył fiszki nie może być pusty" },
          ],
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    await expect(
      flashcardsApi.create(5, { front: "", back: "" })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      fieldErrors: {
        front: "Przód fiszki nie może być pusty",
        back: "Tył fiszki nie może być pusty",
      },
    } satisfies Partial<ApiError>);
  });
});

describe("studyApi", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("starts a study session via GET /api/sets/:setId/study with Bearer token", async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "test-jwt-token");
    const mockSession = {
      setId: 4,
      setName: "Angielski B2",
      totalFlashcards: 2,
      flashcards: [
        {
          id: 10,
          front: "to give up",
          back: "poddać się",
          currentIndex: 1,
          totalFlashcards: 2,
        },
        {
          id: 11,
          front: "to look up",
          back: "wyszukać",
          currentIndex: 2,
          totalFlashcards: 2,
        },
      ],
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(mockSession), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await studyApi.startStudy(4);

    expect(result).toEqual(mockSession);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets/4/study`);
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer test-jwt-token");
    expect(headers.get("Accept")).toBe("application/json");
  });

  it("fetches a single study flashcard via GET /api/sets/:setId/study/:index", async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, "test-jwt-token");
    const mockCard = {
      id: 11,
      front: "to look up",
      back: "wyszukać",
      currentIndex: 2,
      totalFlashcards: 2,
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(mockCard), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const result = await studyApi.getFlashcard(4, 1);

    expect(result).toEqual(mockCard);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/sets/4/study/1`);
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer test-jwt-token");
  });

  it("propagates ApiError when study set is not found", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ message: "Flashcard set not found" }),
        {
          status: 404,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    await expect(studyApi.startStudy(999)).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      message: "Flashcard set not found",
    } satisfies Partial<ApiError>);
  });
});
