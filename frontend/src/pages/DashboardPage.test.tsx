import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, flashcardSetsApi, flashcardsApi } from "@/lib/api";
import { DashboardPage } from "@/pages/DashboardPage";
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

const mockedApi = vi.mocked(flashcardSetsApi);
const mockedFlashcardsApi = vi.mocked(flashcardsApi);

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <DashboardPage />
    </MemoryRouter>
  );
}

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders fetched flashcard sets", async () => {
    const sets: FlashcardSet[] = [
      { id: 1, name: "Angielski B2", description: "Czasowniki nieregularne" },
      { id: 2, name: "Biologia", description: null },
    ];
    mockedApi.getAll.mockResolvedValue(sets);

    renderDashboard();

    expect(await screen.findByText("Angielski B2")).toBeInTheDocument();
    expect(screen.getByText("Czasowniki nieregularne")).toBeInTheDocument();
    expect(screen.getByText("Biologia")).toBeInTheDocument();
    expect(screen.getByText("Brak opisu")).toBeInTheDocument();
    expect(screen.getByLabelText("Liczba zestawów: 2")).toBeInTheDocument();
  });

  it("renders empty state when user has no sets", async () => {
    mockedApi.getAll.mockResolvedValue([]);

    renderDashboard();

    expect(
      await screen.findByText("Nie masz jeszcze żadnych zestawów fiszek")
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: /Utwórz nowy zestaw/i })[0]
    ).toBeEnabled();
  });

  it("validates empty name and creates a new flashcard set", async () => {
    const user = userEvent.setup();
    mockedApi.getAll.mockResolvedValue([]);
    mockedApi.create.mockResolvedValue({
      id: 10,
      name: "Hiszpański A1",
      description: "Podstawowe zwroty",
    });

    renderDashboard();

    await screen.findByText("Nie masz jeszcze żadnych zestawów fiszek");
    await user.click(
      screen.getAllByRole("button", { name: /Utwórz nowy zestaw/i })[0]
    );

    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Utwórz zestaw" }));

    expect(
      within(dialog).getByText("Nazwa zestawu nie może być pusta.")
    ).toBeInTheDocument();
    expect(mockedApi.create).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText("Nazwa zestawu"), "  Hiszpański A1  ");
    await user.type(
      within(dialog).getByLabelText("Opis (opcjonalny)"),
      "  Podstawowe zwroty  "
    );
    await user.click(within(dialog).getByRole("button", { name: "Utwórz zestaw" }));

    await waitFor(() => {
      expect(mockedApi.create).toHaveBeenCalledWith({
        name: "Hiszpański A1",
        description: "Podstawowe zwroty",
      });
    });

    expect(await screen.findByText("Hiszpański A1")).toBeInTheDocument();
    expect(screen.getByText("Podstawowe zwroty")).toBeInTheDocument();
  });

  it("edits an existing flashcard set", async () => {
    const user = userEvent.setup();
    mockedApi.getAll.mockResolvedValue([
      { id: 3, name: "Stara nazwa", description: "Stary opis" },
    ]);
    mockedApi.update.mockResolvedValue({
      id: 3,
      name: "Nowa nazwa",
      description: "Nowy opis",
    });

    renderDashboard();

    await screen.findByText("Stara nazwa");
    await user.click(screen.getByRole("button", { name: "Edytuj zestaw Stara nazwa" }));

    const dialog = await screen.findByRole("dialog");
    const nameInput = within(dialog).getByLabelText("Nazwa zestawu");
    const descInput = within(dialog).getByLabelText("Opis (opcjonalny)");

    expect(nameInput).toHaveValue("Stara nazwa");
    expect(descInput).toHaveValue("Stary opis");

    await user.clear(nameInput);
    await user.type(nameInput, "Nowa nazwa");
    await user.clear(descInput);
    await user.type(descInput, "Nowy opis");
    await user.click(within(dialog).getByRole("button", { name: "Zapisz zmiany" }));

    await waitFor(() => {
      expect(mockedApi.update).toHaveBeenCalledWith(3, {
        name: "Nowa nazwa",
        description: "Nowy opis",
      });
    });

    expect(await screen.findByText("Nowa nazwa")).toBeInTheDocument();
    expect(screen.getByText("Nowy opis")).toBeInTheDocument();
    expect(screen.queryByText("Stara nazwa")).not.toBeInTheDocument();
  });

  it("deletes an existing flashcard set after confirmation", async () => {
    const user = userEvent.setup();
    mockedApi.getAll.mockResolvedValue([
      { id: 5, name: "Chemia organiczna", description: "Alkany i alkeny" },
    ]);
    mockedApi.delete.mockResolvedValue(undefined);

    renderDashboard();

    await screen.findByText("Chemia organiczna");
    await user.click(
      screen.getByRole("button", { name: "Usuń zestaw Chemia organiczna" })
    );

    const alertDialog = await screen.findByRole("alertdialog");
    expect(within(alertDialog).getByText("Usunąć zestaw fiszek?")).toBeInTheDocument();

    await user.click(
      within(alertDialog).getByRole("button", { name: "Usuń zestaw" })
    );

    await waitFor(() => {
      expect(mockedApi.delete).toHaveBeenCalledWith(5);
    });

    expect(
      await screen.findByText("Nie masz jeszcze żadnych zestawów fiszek")
    ).toBeInTheDocument();
  });

  it("filters sets using the search input", async () => {
    const user = userEvent.setup();
    mockedApi.getAll.mockResolvedValue([
      { id: 1, name: "Angielski", description: "Słówka" },
      { id: 2, name: "Historia", description: "Daty z XX wieku" },
    ]);

    renderDashboard();
    await screen.findByText("Angielski");

    const searchInput = screen.getByLabelText("Szukaj zestawów");
    await user.type(searchInput, "Daty");

    expect(screen.queryByText("Angielski")).not.toBeInTheDocument();
    expect(screen.getByText("Historia")).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "nieistniejący");
    expect(screen.getByText("Brak pasujących zestawów")).toBeInTheDocument();

    await user.click(
      screen.getAllByRole("button", { name: "Wyczyść wyszukiwanie" })[1]
    );
    expect(screen.getByText("Angielski")).toBeInTheDocument();
    expect(screen.getByText("Historia")).toBeInTheDocument();
  });

  it("shows error alert on load failure and retries successfully", async () => {
    const user = userEvent.setup();
    mockedApi.getAll
      .mockRejectedValueOnce(new ApiError("Błąd połączenia z serwerem", 500))
      .mockResolvedValueOnce([{ id: 8, name: "Geografia", description: "Stolice" }]);

    renderDashboard();

    expect(
      await screen.findByText("Nie udało się załadować zestawów")
    ).toBeInTheDocument();
    expect(screen.getByText("Błąd połączenia z serwerem")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));

    expect(await screen.findByText("Geografia")).toBeInTheDocument();
  });

  it("renders links to open and study each flashcard set", async () => {
    mockedApi.getAll.mockResolvedValue([
      { id: 1, name: "Angielski B2", description: "Słówka" },
      { id: 2, name: "Biologia", description: null },
    ]);

    renderDashboard();

    const openLink = await screen.findByRole("link", {
      name: "Otwórz zestaw Angielski B2",
    });
    expect(openLink).toHaveAttribute("href", "/sets/1");
    expect(
      screen.getByRole("link", { name: "Otwórz zestaw Biologia" })
    ).toHaveAttribute("href", "/sets/2");

    expect(
      screen.getByRole("link", { name: "Rozpocznij naukę zestawu Angielski B2" })
    ).toHaveAttribute("href", "/sets/1/study");
    expect(
      screen.getByRole("link", { name: "Rozpocznij naukę zestawu Biologia" })
    ).toHaveAttribute("href", "/sets/2/study");
  });

  it("opens add flashcard dialog from dashboard, validates empty fields, and assigns flashcard to selected set", async () => {
    const user = userEvent.setup();
    mockedApi.getAll.mockResolvedValue([
      { id: 1, name: "Angielski B2", description: "Słówka" },
      { id: 2, name: "Biologia", description: "Komórka" },
    ]);
    mockedFlashcardsApi.create.mockResolvedValue({
      id: 50,
      front: "Mitoza",
      back: "Podział jądra komórkowego",
      flashcardSetId: 2,
    });

    renderDashboard();

    await screen.findByText("Angielski B2");
    await user.click(screen.getByRole("button", { name: "Dodaj fiszkę" }));

    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Dodaj fiszkę" })
    );

    expect(
      within(dialog).getByText("Przód fiszki nie może być pusty.")
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Tył fiszki nie może być pusty.")
    ).toBeInTheDocument();
    expect(mockedFlashcardsApi.create).not.toHaveBeenCalled();

    await user.click(within(dialog).getByLabelText("Zestaw fiszek"));
    await user.click(await screen.findByRole("option", { name: "Biologia" }));

    await user.type(within(dialog).getByLabelText("Przód fiszki"), "  Mitoza  ");
    await user.type(
      within(dialog).getByLabelText("Tył fiszki"),
      "  Podział jądra komórkowego  "
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Dodaj fiszkę" })
    );

    await waitFor(() => {
      expect(mockedFlashcardsApi.create).toHaveBeenCalledWith(2, {
        front: "Mitoza",
        back: "Podział jądra komórkowego",
      });
    });
  });
});
