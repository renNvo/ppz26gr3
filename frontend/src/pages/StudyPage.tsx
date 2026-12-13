import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ApiError, studyApi } from "@/api";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { StudySession } from "@/types";

export function StudyPage() {
  const { setId } = useParams<{ setId: string }>();
  const numericSetId = Number(setId);

  const [session, setSession] = useState<StudySession | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!Number.isInteger(numericSetId) || numericSetId <= 0) {
      setError("Nieprawidłowy identyfikator zestawu.");
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    studyApi
      .startStudy(numericSetId)
      .then((data) => {
        if (cancelled) return;
        setSession(data);
        setCurrentIndex(0);
        setIsRevealed(false);
        setIsCompleted(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Nie udało się pobrać fiszek do nauki."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [numericSetId]);

  const total = session?.flashcards.length ?? 0;
  const currentCard = session && total > 0 ? session.flashcards[currentIndex] : null;
  const progressPercent =
    total > 0 ? Math.round(((currentIndex + 1) / total) * 100) : 0;

  function handleNext() {
    if (currentIndex < total - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsRevealed(false);
    } else {
      setIsCompleted(true);
      setIsRevealed(false);
    }
  }

  function handlePrevious() {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setIsRevealed(false);
    }
  }

  function handleRestart() {
    setCurrentIndex(0);
    setIsRevealed(false);
    setIsCompleted(false);
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Ładowanie sesji nauki...</p>
        ) : error || !session ? (
          <Card>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-destructive">
                {error ?? "Nie udało się załadować sesji nauki."}
              </p>
              <Link
                to="/dashboard"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                Wróć do zestawów
              </Link>
            </CardContent>
          </Card>
        ) : total === 0 ? (
          <Card className="border-dashed text-center">
            <CardContent className="py-12">
              <p className="font-semibold">
                Ten zestaw nie ma jeszcze żadnych fiszek
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Link
                  to={`/sets/${session.setId}`}
                  className={buttonClasses({ size: "sm" })}
                >
                  Dodaj fiszki
                </Link>
                <Link
                  to="/dashboard"
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  Wróć do zestawów
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : isCompleted ? (
          <Card className="text-center">
            <CardContent className="space-y-4 py-12">
              <CheckCircle2 className="mx-auto size-10 text-primary" />
              <h1 className="text-2xl font-bold">Sesja nauki zakończona!</h1>
              <p className="text-sm text-muted-foreground">
                Przejrzano wszystkie fiszki z zestawu „{session.setName}” ({total}).
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <Button type="button" onClick={handleRestart}>
                  <RotateCcw className="size-4" />
                  <span>Powtórz zestaw</span>
                </Button>
                {total >= 4 && (
                  <Link
                    to={`/sets/${session.setId}/quiz`}
                    className={buttonClasses({ variant: "quiz" })}
                  >
                    <ClipboardCheck className="size-4" />
                    <span>Rozpocznij quiz</span>
                  </Link>
                )}
                <Link
                  to={`/sets/${session.setId}`}
                  className={buttonClasses({ variant: "outline" })}
                >
                  Wróć do zestawu
                </Link>
                <Link
                  to="/dashboard"
                  className={buttonClasses({ variant: "ghost" })}
                >
                  Moje zestawy
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : currentCard ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold">{session.setName}</h1>
                <p className="text-sm text-muted-foreground">Tryb nauki</p>
              </div>
              <Link
                to={`/sets/${session.setId}`}
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                <ArrowLeft className="size-4" />
                <span>Wróć do zestawu</span>
              </Link>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">
                  Fiszka {currentIndex + 1} z {total}
                </span>
                <span className="text-muted-foreground">{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} />
            </div>

            <Card className="min-h-72 justify-between">
              <CardHeader className="flex-row items-center justify-between">
                <Badge variant="secondary">Pytanie</Badge>
                <Badge variant="outline">#{currentIndex + 1}</Badge>
              </CardHeader>

              <CardContent className="space-y-6 py-6 text-center">
                <p className="whitespace-pre-wrap text-xl font-semibold">
                  {currentCard.front}
                </p>

                {isRevealed ? (
                  <div className="rounded-lg border bg-accent/40 p-4">
                    <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                      Odpowiedź
                    </p>
                    <p className="whitespace-pre-wrap text-base">
                      {currentCard.back}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Kliknij przycisk poniżej, aby odkryć odpowiedź.
                  </p>
                )}
              </CardContent>

              <CardFooter className="justify-center border-t">
                <Button
                  type="button"
                  variant={isRevealed ? "outline" : "default"}
                  onClick={() => setIsRevealed((prev) => !prev)}
                >
                  {isRevealed ? (
                    <>
                      <EyeOff className="size-4" />
                      <span>Ukryj odpowiedź</span>
                    </>
                  ) : (
                    <>
                      <Eye className="size-4" />
                      <span>Pokaż odpowiedź</span>
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>

            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={handlePrevious}
                disabled={currentIndex === 0}
              >
                <ChevronLeft className="size-4" />
                <span>Poprzednia</span>
              </Button>

              <Button type="button" onClick={handleNext}>
                <span>
                  {currentIndex < total - 1 ? "Następna" : "Zakończ naukę"}
                </span>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
