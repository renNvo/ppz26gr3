import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  LogIn,
  PlusCircle,
  RefreshCw,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Navbar } from "@/components/layout/Navbar";
import { StudyCard } from "@/components/study/StudyCard";
import { StudyCompletedCard } from "@/components/study/StudyCompletedCard";
import { StudySkeleton } from "@/components/study/StudySkeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/context/AuthContext";
import { ApiError, studyApi } from "@/lib/api";
import type { StudySession } from "@/types/study";

interface LoadErrorState {
  message: string;
  requiresReauth: boolean;
  isNotFound: boolean;
}

function getStudyLoadErrorState(error: unknown): LoadErrorState {
  if (error instanceof ApiError) {
    const isUserNotFound =
      error.status === 404 && /user not found/i.test(error.message);
    const requiresReauth =
      error.status === 401 || error.status === 403 || isUserNotFound;
    const isNotFound = error.status === 404 && !isUserNotFound;

    if (requiresReauth) {
      return {
        message:
          "Twoja sesja wygasła lub konto nie zostało znalezione. Zaloguj się ponownie.",
        requiresReauth: true,
        isNotFound: false,
      };
    }

    if (isNotFound) {
      return {
        message:
          "Nie znaleziono wybranego zestawu fiszek lub nie masz do niego dostępu.",
        requiresReauth: false,
        isNotFound: true,
      };
    }

    return {
      message: error.message,
      requiresReauth: false,
      isNotFound: false,
    };
  }

  return {
    message: "Nie udało się pobrać fiszek do nauki.",
    requiresReauth: false,
    isNotFound: false,
  };
}

export function StudyPage() {
  const { setId: setIdParam } = useParams<{ setId: string }>();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const numericSetId = useMemo(() => {
    if (!setIdParam || !/^\d+$/.test(setIdParam)) {
      return null;
    }
    const parsed = Number(setIdParam);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
  }, [setIdParam]);

  const [session, setSession] = useState<StudySession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadErrorState | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const requestIdRef = useRef(0);

  const fetchStudySession = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (numericSetId === null) {
      setSession(null);
      setIsLoading(false);
      setLoadError({
        message: "Nieprawidłowy identyfikator zestawu fiszek.",
        requiresReauth: false,
        isNotFound: true,
      });
      return;
    }

    setIsLoading(true);
    setLoadError(null);

    try {
      const data = await studyApi.startStudy(numericSetId);
      if (requestId !== requestIdRef.current) return;

      setSession(data);
      setCurrentIndex(0);
      setIsAnswerRevealed(false);
      setIsCompleted(false);
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      setSession(null);
      setLoadError(getStudyLoadErrorState(error));
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [numericSetId]);

  useEffect(() => {
    void fetchStudySession();
  }, [fetchStudySession]);

  const totalFlashcards = session?.flashcards.length ?? 0;
  const currentFlashcard =
    session && totalFlashcards > 0 ? session.flashcards[currentIndex] : null;
  const progressValue =
    totalFlashcards > 0
      ? Math.round(((currentIndex + 1) / totalFlashcards) * 100)
      : 0;

  const handleToggleAnswer = useCallback(() => {
    setIsAnswerRevealed((prev) => !prev);
  }, []);

  const handlePrevious = useCallback(() => {
    setCurrentIndex((prev) => {
      if (prev <= 0) return prev;
      setIsAnswerRevealed(false);
      return prev - 1;
    });
  }, []);

  const handleNext = useCallback(() => {
    if (totalFlashcards === 0) return;

    if (currentIndex < totalFlashcards - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsAnswerRevealed(false);
      return;
    }

    setIsCompleted(true);
    setIsAnswerRevealed(false);
  }, [currentIndex, totalFlashcards]);

  const handleRestart = useCallback(() => {
    setCurrentIndex(0);
    setIsAnswerRevealed(false);
    setIsCompleted(false);
  }, []);

  function handleReauth() {
    logout();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    if (
      isLoading ||
      loadError ||
      !session ||
      session.flashcards.length === 0 ||
      isCompleted
    ) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      const isTextField =
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        tagName === "SELECT" ||
        Boolean(target?.isContentEditable);

      if (isTextField) {
        return;
      }

      if (event.code === "Space" || event.key === " ") {
        if (tagName === "BUTTON" || tagName === "A") {
          return;
        }
        event.preventDefault();
        handleToggleAnswer();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrevious();
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    handleNext,
    handlePrevious,
    handleToggleAnswer,
    isCompleted,
    isLoading,
    loadError,
    session,
  ]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/dashboard">Moje zestawy</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {numericSetId !== null ? (
                <BreadcrumbLink asChild>
                  <Link to={`/sets/${numericSetId}`}>
                    {session?.setName ?? "Szczegóły zestawu"}
                  </Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>Zestaw</BreadcrumbPage>
              )}
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Nauka</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {isLoading ? (
          <StudySkeleton />
        ) : loadError || !session ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Nie udało się załadować sesji nauki</AlertTitle>
            <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>
                {loadError?.message ?? "Nie udało się pobrać fiszek do nauki."}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to="/dashboard">
                    <ArrowLeft className="size-4" />
                    <span>Wróć do zestawów</span>
                  </Link>
                </Button>
                {!loadError?.isNotFound && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void fetchStudySession()}
                  >
                    <RefreshCw className="size-4" />
                    <span>Spróbuj ponownie</span>
                  </Button>
                )}
                {loadError?.requiresReauth && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={handleReauth}
                  >
                    <LogIn className="size-4" />
                    <span>Zaloguj się ponownie</span>
                  </Button>
                )}
              </div>
            </AlertDescription>
          </Alert>
        ) : totalFlashcards === 0 ? (
          <Card className="border-dashed bg-card/60">
            <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Layers className="size-6" />
              </div>

              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                Ten zestaw nie ma jeszcze żadnych fiszek
              </h1>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Dodaj pierwszą fiszkę do zestawu „{session.setName}”, aby móc
                rozpocząć naukę.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button asChild>
                  <Link to={`/sets/${session.setId}`}>
                    <PlusCircle className="size-4" />
                    <span>Dodaj fiszki</span>
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/dashboard">
                    <ArrowLeft className="size-4" />
                    <span>Wróć do zestawów</span>
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : isCompleted ? (
          <StudyCompletedCard
            setId={session.setId}
            setName={session.setName}
            totalFlashcards={totalFlashcards}
            onRestart={handleRestart}
          />
        ) : currentFlashcard ? (
          <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {session.setName}
                </h1>
                <p className="text-sm text-muted-foreground">Tryb nauki</p>
              </div>

              <Button asChild variant="outline" size="sm">
                <Link to={`/sets/${session.setId}`}>
                  <ArrowLeft className="size-4" />
                  <span>Wróć do zestawu</span>
                </Link>
              </Button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span aria-live="polite" className="font-medium text-foreground">
                  Fiszka {currentIndex + 1} z {totalFlashcards}
                </span>
                <span className="text-muted-foreground">{progressValue}%</span>
              </div>
              <Progress value={progressValue} aria-label="Postęp nauki" />
            </div>

            <StudyCard
              flashcard={currentFlashcard}
              position={currentIndex + 1}
              total={totalFlashcards}
              isAnswerRevealed={isAnswerRevealed}
              onToggleAnswer={handleToggleAnswer}
            />

            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handlePrevious}
                disabled={currentIndex === 0}
              >
                <ChevronLeft className="size-4" />
                <span>Poprzednia</span>
              </Button>

              {currentIndex < totalFlashcards - 1 ? (
                <Button type="button" onClick={handleNext}>
                  <span>Następna</span>
                  <ChevronRight className="size-4" />
                </Button>
              ) : (
                <Button type="button" onClick={handleNext}>
                  <CheckCircle2 className="size-4" />
                  <span>Zakończ naukę</span>
                </Button>
              )}
            </div>

            <div
              aria-hidden="true"
              className="hidden items-center justify-center gap-4 pt-1 text-xs text-muted-foreground sm:flex"
            >
              <span className="inline-flex items-center gap-1.5">
                <Kbd>Spacja</Kbd>
                <span>Pokaż / ukryj odpowiedź</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>←</Kbd>
                <span>Poprzednia</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Kbd>→</Kbd>
                <span>Następna</span>
              </span>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
