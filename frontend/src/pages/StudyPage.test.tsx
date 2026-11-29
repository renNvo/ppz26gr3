import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, studyApi } from "@/lib/api";
import { StudyPage } from "@/pages/StudyPage";
import type { StudySession } from "@/types/study";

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
    studyApi: {
      startStudy: vi.fn(),
      getFlashcard: vi.fn(),
    },
  };
});

const mockedStudyApi = vi.mocked(studyApi);

const STUDY_SESSION: StudySession = {
  setId: 1,
  setName: "Angielski B2",
  totalFlashcards: 3,
  flashcards: [
    {
      id: 10,
      front: "to give up",
      back: "poddać się",
      currentIndex: 1,
      totalFlashcards: 3,
    },
    {
      id: 11,
      front: "to look up",
      back: "wyszukać",
      currentIndex: 2,
      totalFlashcards: 3,
    },
    {
      id: 12,
      front: "to carry on",
      back: "kontynuować",
      currentIndex: 3,
      totalFlashcards: 3,
    },
  ],
};

function renderStudyPage(setId = "1") {
  return render(
    <MemoryRouter initialEntries={[`/sets/${setId}/study`]}>
      <Routes>
        <Route path="/sets/:setId/study" element={<StudyPage />} />
        <Route path="/sets/:setId" element={<div>Set Detail Mock</div>} />
        <Route path="/dashboard" element={<div>Dashboard Mock</div>} />
        <Route path="/login" element={<div>Login Mock</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("StudyPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches flashcards from the selected set and shows only the question initially", async () => {
    mockedStudyApi.startStudy.mockResolvedValue(STUDY_SESSION);

    renderStudyPage("1");

    expect(
      await screen.findByRole("heading", { name: "Angielski B2" })
    ).toBeInTheDocument();
    expect(mockedStudyApi.startStudy).toHaveBeenCalledWith(1);

    expect(screen.getByRole("link", { name: "Moje zestawy" })).toHaveAttribute(
      "href",
      "/dashboard"
    );
    expect(screen.getByRole("link", { name: "Angielski B2" })).toHaveAttribute(
      "href",
      "/sets/1"
    );

    expect(screen.getByText("Fiszka 1 z 3")).toBeInTheDocument();
    expect(screen.getByText("33%")).toBeInTheDocument();
    expect(screen.getByText("to give up")).toBeInTheDocument();
    expect(screen.queryByText("poddać się")).not.toBeInTheDocument();
  });

  it("reveals and hides the answer when toggling the reveal button", async () => {
    const user = userEvent.setup();
    mockedStudyApi.startStudy.mockResolvedValue(STUDY_SESSION);

    renderStudyPage("1");

    await screen.findByText("to give up");
    expect(screen.queryByText("poddać się")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Pokaż odpowiedź" }));
    expect(screen.getByText("poddać się")).toBeInTheDocument();
    expect(screen.getByText("Odpowiedź odkryta")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ukryj odpowiedź" }));
    expect(screen.queryByText("poddać się")).not.toBeInTheDocument();
  });

  it("navigates between flashcards and resets answer visibility on card change", async () => {
    const user = userEvent.setup();
    mockedStudyApi.startStudy.mockResolvedValue(STUDY_SESSION);

    renderStudyPage("1");

    await screen.findByText("to give up");
    const prevButton = screen.getByRole("button", { name: "Poprzednia" });
    const nextButton = screen.getByRole("button", { name: "Następna" });

    expect(prevButton).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Pokaż odpowiedź" }));
    expect(screen.getByText("poddać się")).toBeInTheDocument();

    await user.click(nextButton);
    expect(screen.getByText("Fiszka 2 z 3")).toBeInTheDocument();
    expect(screen.getByText("to look up")).toBeInTheDocument();
    expect(screen.queryByText("wyszukać")).not.toBeInTheDocument();
    expect(prevButton).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Pokaż odpowiedź" }));
    expect(screen.getByText("wyszukać")).toBeInTheDocument();

    await user.click(prevButton);
    expect(screen.getByText("Fiszka 1 z 3")).toBeInTheDocument();
    expect(screen.getByText("to give up")).toBeInTheDocument();
    expect(screen.queryByText("poddać się")).not.toBeInTheDocument();
  });

  it("supports keyboard shortcuts for toggling answer and navigating cards", async () => {
    const user = userEvent.setup();
    mockedStudyApi.startStudy.mockResolvedValue(STUDY_SESSION);

    renderStudyPage("1");

    await screen.findByText("to give up");

    await user.keyboard(" ");
    expect(screen.getByText("poddać się")).toBeInTheDocument();

    await user.keyboard(" ");
    expect(screen.queryByText("poddać się")).not.toBeInTheDocument();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Fiszka 2 z 3")).toBeInTheDocument();
    expect(screen.getByText("to look up")).toBeInTheDocument();

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Fiszka 1 z 3")).toBeInTheDocument();
    expect(screen.getByText("to give up")).toBeInTheDocument();
  });

  it("completes the session from the last flashcard and allows restarting", async () => {
    const user = userEvent.setup();
    mockedStudyApi.startStudy.mockResolvedValue(STUDY_SESSION);

    renderStudyPage("1");

    await screen.findByText("to give up");
    await user.click(screen.getByRole("button", { name: "Następna" }));
    await user.click(screen.getByRole("button", { name: "Następna" }));

    expect(screen.getByText("Fiszka 3 z 3")).toBeInTheDocument();
    expect(screen.getByText("to carry on")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Zakończ naukę" }));

    expect(
      screen.getByRole("heading", { name: "Sesja nauki zakończona!" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Przejrzano wszystkie fiszki z zestawu „Angielski B2” \(3\)\./)
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Wróć do zestawu" })).toHaveAttribute(
      "href",
      "/sets/1"
    );

    await user.click(screen.getByRole("button", { name: "Powtórz zestaw" }));

    expect(screen.getByText("Fiszka 1 z 3")).toBeInTheDocument();
    expect(screen.getByText("to give up")).toBeInTheDocument();
    expect(screen.queryByText("poddać się")).not.toBeInTheDocument();
  });

  it("renders empty state when the selected set has no flashcards", async () => {
    mockedStudyApi.startStudy.mockResolvedValue({
      setId: 1,
      setName: "Pusty zestaw",
      totalFlashcards: 0,
      flashcards: [],
    });

    renderStudyPage("1");

    expect(
      await screen.findByRole("heading", {
        name: "Ten zestaw nie ma jeszcze żadnych fiszek",
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dodaj fiszki" })).toHaveAttribute(
      "href",
      "/sets/1"
    );
    expect(
      screen.getByRole("link", { name: "Wróć do zestawów" })
    ).toHaveAttribute("href", "/dashboard");
  });

  it("handles server errors with retry, 404 not found, 401 re-auth, and invalid setId", async () => {
    const user = userEvent.setup();

    mockedStudyApi.startStudy
      .mockRejectedValueOnce(new ApiError("Błąd serwera", 500))
      .mockResolvedValueOnce(STUDY_SESSION);

    const { unmount } = renderStudyPage("1");

    expect(
      await screen.findByText("Nie udało się załadować sesji nauki")
    ).toBeInTheDocument();
    expect(screen.getByText("Błąd serwera")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));
    expect(await screen.findByText("to give up")).toBeInTheDocument();
    unmount();

    mockedStudyApi.startStudy.mockRejectedValueOnce(
      new ApiError("Flashcard set not found", 404)
    );
    const notFoundRender = renderStudyPage("99");
    expect(
      await screen.findByText(
        "Nie znaleziono wybranego zestawu fiszek lub nie masz do niego dostępu."
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Spróbuj ponownie" })
    ).not.toBeInTheDocument();
    notFoundRender.unmount();

    mockedStudyApi.startStudy.mockRejectedValueOnce(
      new ApiError("Unauthorized", 401)
    );
    const unauthRender = renderStudyPage("1");
    expect(
      await screen.findByText(
        "Twoja sesja wygasła lub konto nie zostało znalezione. Zaloguj się ponownie."
      )
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Zaloguj się ponownie" })
    );
    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Login Mock")).toBeInTheDocument();
    unauthRender.unmount();

    renderStudyPage("abc");
    expect(
      await screen.findByText("Nieprawidłowy identyfikator zestawu fiszek.")
    ).toBeInTheDocument();
    expect(mockedStudyApi.startStudy).toHaveBeenCalledTimes(4);
  });
});
