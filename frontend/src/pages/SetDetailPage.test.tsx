import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, flashcardSetsApi, flashcardsApi } from "@/lib/api";
import { SetDetailPage } from "@/pages/SetDetailPage";
import type { Flashcard } from "@/types/flashcard";
import type { FlashcardSet } from "@/types/flashcardSet";

const mockLogout = vi.fn();

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 1, username: "jan_kowalski" },
    token: "mock-token",
    isAuthenticated: true,
    login: vi.fn(),
    register: vi.fn(),
    logout: mockLogout,
  }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("@/context/ThemeContext", () => ({
  useTheme: () => ({
    theme: "light",
    setTheme: vi.fn(),
    resolvedTheme: "light",
  }),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    flashcardSetsApi: {
      getAll: vi.fn(),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    flashcardsApi: {
      getAll: vi.fn(),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
});

const mockedSetsApi = vi.mocked(flashcardSetsApi);
const mockedFlashcardsApi = vi.mocked(flashcardsApi);

const SET_ONE: FlashcardSet = {
  id: 1,
  name: "Angielski B2",
  description: "Czasowniki frazowe",
};

const SET_TWO: FlashcardSet = {
  id: 2,
  name: "Biologia",
  description: "Komórka",
};

function renderSetDetail(setId = "1") {
  return render(
    <MemoryRouter initialEntries={[`/sets/${setId}`]}>
      <Routes>
        <Route path="/sets/:setId" element={<SetDetailPage />} />
        <Route path="/dashboard" element={<div>Dashboard Mock</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("SetDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders set details, breadcrumb, and fetched flashcards", async () => {
    const cards: Flashcard[] = [
      { id: 10, front: "to give up", back: "poddać się", flashcardSetId: 1 },
      { id: 11, front: "to look up", back: "wyszukać", flashcardSetId: 1 },
    ];
    mockedSetsApi.getById.mockResolvedValue(SET_ONE);
    mockedSetsApi.getAll.mockResolvedValue([SET_ONE, SET_TWO]);
    mockedFlashcardsApi.getAll.mockResolvedValue(cards);

    renderSetDetail("1");

    expect(
      await screen.findByRole("heading", { name: "Angielski B2" })
    ).toBeInTheDocument();
    expect(screen.getByText("Czasowniki frazowe")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Moje zestawy" })).toHaveAttribute(
      "href",
      "/dashboard"
    );
    expect(screen.getByLabelText("Liczba fiszek: 2")).toBeInTheDocument();
    expect(screen.getByText("to give up")).toBeInTheDocument();
    expect(screen.getByText("poddać się")).toBeInTheDocument();
    expect(screen.getByText("to look up")).toBeInTheDocument();
    expect(screen.getByText("wyszukać")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Rozpocznij naukę" })
    ).toHaveAttribute("href", "/sets/1/study");
  });

  it("renders empty state when set has no flashcards", async () => {
    mockedSetsApi.getById.mockResolvedValue(SET_ONE);
    mockedSetsApi.getAll.mockResolvedValue([SET_ONE]);
    mockedFlashcardsApi.getAll.mockResolvedValue([]);

    renderSetDetail("1");

    expect(
      await screen.findByText("Ten zestaw nie ma jeszcze żadnych fiszek")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Liczba fiszek: 0")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Rozpocznij naukę" })
    ).toBeDisabled();
  });

  it("blocks empty or whitespace-only flashcard submission with validation errors", async () => {
    const user = userEvent.setup();
    mockedSetsApi.getById.mockResolvedValue(SET_ONE);
    mockedSetsApi.getAll.mockResolvedValue([SET_ONE]);
    mockedFlashcardsApi.getAll.mockResolvedValue([]);

    renderSetDetail("1");

    await screen.findByText("Ten zestaw nie ma jeszcze żadnych fiszek");
    await user.click(screen.getByRole("button", { name: "Dodaj fiszkę" }));

    expect(
      screen.getByText("Przód fiszki nie może być pusty.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Tył fiszki nie może być pusty.")
    ).toBeInTheDocument();
    expect(mockedFlashcardsApi.create).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Przód fiszki"), "   ");
    await user.type(screen.getByLabelText("Tył fiszki"), "  \n ");
    await user.click(screen.getByRole("button", { name: "Dodaj fiszkę" }));

    expect(
      screen.getByText("Przód fiszki nie może być pusty.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Tył fiszki nie może być pusty.")
    ).toBeInTheDocument();
    expect(mockedFlashcardsApi.create).not.toHaveBeenCalled();
  });

  it("creates a flashcard in the current set, appends it to the list, and resets inputs", async () => {
    const user = userEvent.setup();
    mockedSetsApi.getById.mockResolvedValue(SET_ONE);
    mockedSetsApi.getAll.mockResolvedValue([SET_ONE, SET_TWO]);
    mockedFlashcardsApi.getAll.mockResolvedValue([]);
    mockedFlashcardsApi.create.mockResolvedValue({
      id: 99,
      front: "to carry on",
      back: "kontynuować",
      flashcardSetId: 1,
    });

    renderSetDetail("1");

    await screen.findByText("Ten zestaw nie ma jeszcze żadnych fiszek");

    const frontInput = screen.getByLabelText("Przód fiszki");
    const backInput = screen.getByLabelText("Tył fiszki");

    await user.type(frontInput, "  to carry on  ");
    await user.type(backInput, "  kontynuować  ");
    await user.click(screen.getByRole("button", { name: "Dodaj fiszkę" }));

    await waitFor(() => {
      expect(mockedFlashcardsApi.create).toHaveBeenCalledWith(1, {
        front: "to carry on",
        back: "kontynuować",
      });
    });

    expect(await screen.findByText("to carry on")).toBeInTheDocument();
    expect(screen.getByText("kontynuować")).toBeInTheDocument();
    expect(screen.getByLabelText("Liczba fiszek: 1")).toBeInTheDocument();
    expect(frontInput).toHaveValue("");
    expect(backInput).toHaveValue("");
  });

  it("allows assigning a new flashcard to another set via Select without adding it to the current list", async () => {
    const user = userEvent.setup();
    mockedSetsApi.getById.mockResolvedValue(SET_ONE);
    mockedSetsApi.getAll.mockResolvedValue([SET_ONE, SET_TWO]);
    mockedFlashcardsApi.getAll.mockResolvedValue([]);
    mockedFlashcardsApi.create.mockResolvedValue({
      id: 105,
      front: "Mitochondrium",
      back: "Organellum produkujące ATP",
      flashcardSetId: 2,
    });

    renderSetDetail("1");

    await screen.findByText("Ten zestaw nie ma jeszcze żadnych fiszek");

    const selectTrigger = screen.getByLabelText("Zestaw fiszek");
    await user.click(selectTrigger);

    const otherSetOption = await screen.findByRole("option", {
      name: "Biologia",
    });
    await user.click(otherSetOption);

    await user.type(screen.getByLabelText("Przód fiszki"), "Mitochondrium");
    await user.type(
      screen.getByLabelText("Tył fiszki"),
      "Organellum produkujące ATP"
    );
    await user.click(screen.getByRole("button", { name: "Dodaj fiszkę" }));

    await waitFor(() => {
      expect(mockedFlashcardsApi.create).toHaveBeenCalledWith(2, {
        front: "Mitochondrium",
        back: "Organellum produkujące ATP",
      });
    });

    expect(
      screen.getByText("Ten zestaw nie ma jeszcze żadnych fiszek")
    ).toBeInTheDocument();
    expect(screen.queryByText("Mitochondrium")).not.toBeInTheDocument();
  });

  it("edits an existing flashcard via the edit dialog", async () => {
    const user = userEvent.setup();
    mockedSetsApi.getById.mockResolvedValue(SET_ONE);
    mockedSetsApi.getAll.mockResolvedValue([SET_ONE]);
    mockedFlashcardsApi.getAll.mockResolvedValue([
      { id: 15, front: "Stary przód", back: "Stary tył", flashcardSetId: 1 },
    ]);
    mockedFlashcardsApi.update.mockResolvedValue({
      id: 15,
      front: "Nowy przód",
      back: "Nowy tył",
      flashcardSetId: 1,
    });

    renderSetDetail("1");

    await screen.findByText("Stary przód");
    await user.click(screen.getByRole("button", { name: "Edytuj fiszkę 1" }));

    const dialog = await screen.findByRole("dialog");
    const frontInput = within(dialog).getByLabelText("Przód fiszki");
    const backInput = within(dialog).getByLabelText("Tył fiszki");

    expect(frontInput).toHaveValue("Stary przód");
    expect(backInput).toHaveValue("Stary tył");

    await user.clear(frontInput);
    await user.type(frontInput, "Nowy przód");
    await user.clear(backInput);
    await user.type(backInput, "Nowy tył");
    await user.click(
      within(dialog).getByRole("button", { name: "Zapisz zmiany" })
    );

    await waitFor(() => {
      expect(mockedFlashcardsApi.update).toHaveBeenCalledWith(1, 15, {
        front: "Nowy przód",
        back: "Nowy tył",
      });
    });

    expect(await screen.findByText("Nowy przód")).toBeInTheDocument();
    expect(screen.getByText("Nowy tył")).toBeInTheDocument();
    expect(screen.queryByText("Stary przód")).not.toBeInTheDocument();
  });

  it("deletes an existing flashcard after confirmation", async () => {
    const user = userEvent.setup();
    mockedSetsApi.getById.mockResolvedValue(SET_ONE);
    mockedSetsApi.getAll.mockResolvedValue([SET_ONE]);
    mockedFlashcardsApi.getAll.mockResolvedValue([
      { id: 21, front: "Do usunięcia", back: "Odpowiedź", flashcardSetId: 1 },
    ]);
    mockedFlashcardsApi.delete.mockResolvedValue(undefined);

    renderSetDetail("1");

    await screen.findByText("Do usunięcia");
    await user.click(screen.getByRole("button", { name: "Usuń fiszkę 1" }));

    const alertDialog = await screen.findByRole("alertdialog");
    expect(within(alertDialog).getByText("Usunąć fiszkę?")).toBeInTheDocument();

    await user.click(
      within(alertDialog).getByRole("button", { name: "Usuń fiszkę" })
    );

    await waitFor(() => {
      expect(mockedFlashcardsApi.delete).toHaveBeenCalledWith(1, 21);
    });

    expect(
      await screen.findByText("Ten zestaw nie ma jeszcze żadnych fiszek")
    ).toBeInTheDocument();
  });

  it("filters flashcards using search input and handles load error with retry", async () => {
    const user = userEvent.setup();
    mockedSetsApi.getById
      .mockRejectedValueOnce(new ApiError("Błąd połączenia z serwerem", 500))
      .mockResolvedValueOnce(SET_ONE);
    mockedSetsApi.getAll.mockResolvedValue([SET_ONE]);
    mockedFlashcardsApi.getAll.mockResolvedValue([
      { id: 1, front: "apple", back: "jabłko", flashcardSetId: 1 },
      { id: 2, front: "river", back: "rzeka", flashcardSetId: 1 },
    ]);

    renderSetDetail("1");

    expect(
      await screen.findByText("Nie udało się załadować zestawu")
    ).toBeInTheDocument();
    expect(screen.getByText("Błąd połączenia z serwerem")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));

    expect(await screen.findByText("apple")).toBeInTheDocument();
    expect(screen.getByText("river")).toBeInTheDocument();

    const searchInput = screen.getByLabelText("Szukaj fiszek");
    await user.type(searchInput, "rzeka");

    expect(screen.queryByText("apple")).not.toBeInTheDocument();
    expect(screen.getByText("river")).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "nieistniejąca");
    expect(screen.getByText("Brak pasujących fiszek")).toBeInTheDocument();

    await user.click(
      screen.getAllByRole("button", { name: "Wyczyść wyszukiwanie" })[1]
    );
    expect(screen.getByText("apple")).toBeInTheDocument();
    expect(screen.getByText("river")).toBeInTheDocument();
  });
});
