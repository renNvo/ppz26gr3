import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  History,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError, clearAuth, isSessionExpiredError, quizApi, setsApi } from "@/api";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { QuizQuestion, QuizResult, QuizStepResponse } from "@/types";

const OPTION_LETTERS = ["A", "B", "C", "D"];

let pendingQuizStart: {
  key: string;
  promise: Promise<QuizStepResponse>;
  createdAt: number;
} | null = null;

function startQuizOnce(setId: number, attemptKey: number): Promise<QuizStepResponse> {
  const key = `${setId}:${attemptKey}`;
  const now = Date.now();
  if (pendingQuizStart && pendingQuizStart.key === key && now - pendingQuizStart.createdAt < 300) {
    return pendingQuizStart.promise;
  }

  const promise = quizApi.startQuiz(setId).catch((err) => {
    if (pendingQuizStart?.promise === promise) {
      pendingQuizStart = null;
    }
    throw err;
  });

  pendingQuizStart = { key, promise, createdAt: now };
  return promise;
}

export function QuizPage() {
  const navigate = useNavigate();
  const { setId } = useParams<{ setId: string }>();
  const numericSetId = Number(setId);

  const [attemptKey, setAttemptKey] = useState(0);
  const [quizId, setQuizId] = useState<number | null>(null);
  const [setName, setSetName] = useState("Quiz indywidualny");
  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tooFewCards, setTooFewCards] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!Number.isInteger(numericSetId) || numericSetId <= 0) {
      setError("Nieprawidłowy identyfikator zestawu.");
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setSubmitError(null);
    setTooFewCards(false);
    setNeedsReauth(false);
    setSelectedOptionId(null);
    setResult(null);
    setQuestion(null);

    Promise.all([
      startQuizOnce(numericSetId, attemptKey),
      setsApi.getById(numericSetId).catch(() => null),
    ])
      .then(([step, setInfo]) => {
        if (cancelled) return;
        setQuizId(step.quizId);
        if (setInfo?.name) {
          setSetName(setInfo.name);
        }
        if (step.finished && step.result) {
          setResult(step.result);
          setSetName(step.result.setName);
        } else {
          setQuestion(step.question);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (isSessionExpiredError(err)) {
          setNeedsReauth(true);
          setError("Sesja wygasła. Zaloguj się ponownie.");
          return;
        }
        if (
          err instanceof ApiError &&
          err.status === 400 &&
          /at least 4|4 flashcards|4 fiszek/i.test(err.message)
        ) {
          setTooFewCards(true);
          return;
        }
        setError(
          err instanceof ApiError
            ? err.message
            : "Nie udało się uruchomić quizu."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [numericSetId, attemptKey]);

  async function handleSubmitAnswer() {
    if (
      quizId === null ||
      !question ||
      selectedOptionId === null ||
      isSubmitting
    ) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const step = await quizApi.submitAnswer(quizId, {
        questionNumber: question.questionNumber,
        optionId: selectedOptionId,
      });

      if (step.finished && step.result) {
        setResult(step.result);
        setQuestion(null);
        setSelectedOptionId(null);
      } else {
        setQuestion(step.question);
        setSelectedOptionId(null);
      }
    } catch (err) {
      if (isSessionExpiredError(err)) {
        setNeedsReauth(true);
        setSubmitError("Sesja wygasła. Zaloguj się ponownie.");
      } else {
        setSubmitError(
          err instanceof ApiError
            ? err.message
            : "Nie udało się zapisać odpowiedzi."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const progressPercent = question
    ? Math.round((question.questionNumber / question.totalQuestions) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Przygotowywanie quizu...</p>
        ) : tooFewCards ? (
          <Card className="border-dashed text-center">
            <CardContent className="space-y-4 py-12">
              <h1 className="text-xl font-bold">
                Za mało fiszek do uruchomienia quizu
              </h1>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Quiz wymaga co najmniej 4 fiszek w zestawie, aby wylosować 4
                warianty odpowiedzi (1 poprawna i 3 błędne).
              </p>
              <div className="flex justify-center gap-2 pt-2">
                <Link
                  to={`/sets/${numericSetId}`}
                  className={buttonClasses()}
                >
                  Dodaj fiszki
                </Link>
                <Link
                  to="/dashboard"
                  className={buttonClasses({ variant: "outline" })}
                >
                  Wróć do zestawów
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : error ? (
          <Card>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-destructive">{error}</p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAttemptKey((n) => n + 1)}
                >
                  Spróbuj ponownie
                </Button>
                {needsReauth && (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      clearAuth();
                      navigate("/login", { replace: true });
                    }}
                  >
                    Zaloguj się ponownie
                  </Button>
                )}
                <Link
                  to="/dashboard"
                  className={buttonClasses({ variant: "ghost", size: "sm" })}
                >
                  Wróć do zestawów
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : result ? (
          <div className="space-y-6">
            <Card>
              <CardHeader className="items-center text-center">
                <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Trophy className="size-7" />
                </div>
                <CardTitle className="text-2xl font-bold">
                  Quiz zakończony!
                </CardTitle>
                <CardDescription>Zestaw: {result.setName}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border bg-muted/30 p-4 text-center">
                    <p className="text-xs text-muted-foreground">Wynik punktowy</p>
                    <p className="mt-1 text-2xl font-bold">
                      {result.pointsEarned} / {result.maxPoints}
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-4 text-center">
                    <p className="text-xs text-muted-foreground">Wynik procentowy</p>
                    <p className="mt-1 text-2xl font-bold text-primary">
                      {result.scorePercent}%
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-4 text-center">
                    <p className="text-xs text-muted-foreground">
                      Poprawne / błędne
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {result.correctAnswers} / {result.incorrectAnswers}
                    </p>
                  </div>
                </div>

                <Progress
                  value={result.scorePercent}
                  aria-label="Wynik procentowy"
                />
              </CardContent>

              <CardFooter className="flex flex-wrap justify-center gap-2 border-t">
                <Button type="button" onClick={() => setAttemptKey((n) => n + 1)}>
                  <RotateCcw className="size-4" />
                  <span>Rozwiąż ponownie</span>
                </Button>
                <Link
                  to={`/sets/${result.setId}/study`}
                  className={buttonClasses({ variant: "secondary" })}
                >
                  <GraduationCap className="size-4" />
                  <span>Powtórz w trybie nauki</span>
                </Link>
                <Link
                  to="/history"
                  className={buttonClasses({ variant: "outline" })}
                >
                  <History className="size-4" />
                  <span>Moje postępy</span>
                </Link>
                <Link
                  to={`/sets/${result.setId}`}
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
              </CardFooter>
            </Card>

            <Card>
              <CardHeader className="border-b pb-4">
                <CardTitle className="text-lg">Podsumowanie odpowiedzi</CardTitle>
                <CardDescription>
                  Twoje odpowiedzi porównane z poprawnymi odpowiedziami.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {result.results.map((item, index) => (
                  <div
                    key={`${item.question}-${index}`}
                    className="space-y-2 rounded-lg border p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="whitespace-pre-wrap font-medium">
                        {index + 1}. {item.question}
                      </p>
                      <Badge variant={item.correct ? "default" : "destructive"}>
                        {item.correct ? (
                          <CheckCircle2 className="size-3" />
                        ) : (
                          <XCircle className="size-3" />
                        )}
                        <span>{item.correct ? "Poprawna" : "Błędna"}</span>
                      </Badge>
                    </div>

                    <div className="grid gap-2 text-sm sm:grid-cols-2">
                      <p>
                        <span className="text-muted-foreground">
                          Twoja odpowiedź:{" "}
                        </span>
                        <span
                          className={
                            item.correct
                              ? "whitespace-pre-wrap font-medium"
                              : "whitespace-pre-wrap font-medium text-destructive"
                          }
                        >
                          {item.selectedAnswer}
                        </span>
                      </p>
                      <p>
                        <span className="text-muted-foreground">
                          Poprawna odpowiedź:{" "}
                        </span>
                        <span className="whitespace-pre-wrap font-medium">
                          {item.correctAnswer}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        ) : question ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold">{setName}</h1>
                <p className="text-sm text-muted-foreground">Tryb quizu</p>
              </div>
              <Link
                to={`/sets/${numericSetId}`}
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                <ArrowLeft className="size-4" />
                <span>Wróć do zestawu</span>
              </Link>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">
                  Pytanie {question.questionNumber} z {question.totalQuestions}
                </span>
                <span className="text-muted-foreground">{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} aria-label="Postęp quizu" />
            </div>

            {submitError && (
              <div className="flex flex-col gap-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between">
                <span>{submitError}</span>
                {needsReauth && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      clearAuth();
                      navigate("/login", { replace: true });
                    }}
                  >
                    Zaloguj się ponownie
                  </Button>
                )}
              </div>
            )}

            <Card>
              <CardHeader className="border-b pb-4">
                <Badge variant="secondary">
                  Pytanie {question.questionNumber} z {question.totalQuestions}
                </Badge>
                <CardTitle className="whitespace-pre-wrap pt-2 text-xl">
                  {question.question}
                </CardTitle>
                <CardDescription>
                  Wybierz jedną poprawną odpowiedź.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                {question.options.map((option, index) => {
                  const isSelected = selectedOptionId === option.id;
                  const letter = OPTION_LETTERS[index] ?? String(index + 1);

                  return (
                    <label
                      key={`${question.questionNumber}-${option.id}`}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors hover:bg-accent/50",
                        isSelected && "border-primary bg-primary/5 ring-1 ring-primary"
                      )}
                    >
                      <input
                        type="radio"
                        name="quiz-option"
                        value={option.id}
                        checked={isSelected}
                        disabled={isSubmitting}
                        onChange={() => {
                          setSelectedOptionId(option.id);
                          setSubmitError(null);
                        }}
                        className="size-4 accent-primary"
                      />
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                        {letter}
                      </span>
                      <span className="whitespace-pre-wrap text-base">
                        {option.text}
                      </span>
                    </label>
                  );
                })}
              </CardContent>

              <CardFooter className="flex flex-col gap-3 border-t sm:flex-row sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  {selectedOptionId === null
                    ? "Wybierz odpowiedź, aby przejść dalej."
                    : "Odpowiedź wybrana."}
                </p>

                <Button
                  type="button"
                  onClick={() => void handleSubmitAnswer()}
                  disabled={selectedOptionId === null || isSubmitting}
                >
                  {isSubmitting ? (
                    <span>Zapisywanie...</span>
                  ) : question.questionNumber === question.totalQuestions ? (
                    <>
                      <CheckCircle2 className="size-4" />
                      <span>Zakończ quiz</span>
                    </>
                  ) : (
                    <>
                      <span>Następne pytanie</span>
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </>
        ) : null}
      </main>
    </div>
  );
}
