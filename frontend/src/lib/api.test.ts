import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  API_BASE_URL,
  AUTH_TOKEN_STORAGE_KEY,
  ApiError,
  flashcardSetsApi,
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
