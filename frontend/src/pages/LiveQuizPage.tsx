import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  LogOut,
  Play,
  Radio,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ApiError,
  clearAuth,
  getUsername,
  isLoggedIn,
  isSessionExpiredError,
  liveApi,
  setsApi,
} from "@/api";
import { LiveRankingCard } from "@/components/LiveRankingCard";
import { Navbar } from "@/components/Navbar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  connectLiveRoom,
  type LiveConnectionState,
  type LiveRoomConnection,
} from "@/lib/liveSocket";
import { cn } from "@/lib/utils";
import type {
  FlashcardSet,
  LiveLobby,
  LiveProgress,
  LiveQuestion,
  LiveResults,
} from "@/types";

const OPTION_LETTERS = ["A", "B", "C", "D"];

type LiveSession =
  | {
      role: "host";
      code: string;
      hostToken: string;
      nickname: string;
    }
  | {
      role: "player";
      code: string;
      playerToken: string;
      nickname: string;
    };

function mapLiveHttpError(
  err: unknown,
  action: "create" | "join" | "start",
  fallback: string
): string {
  if (!(err instanceof ApiError)) {
    return fallback;
  }

  const generic =
    !err.message ||
    /^Błąd serwera \(\d+\)\.?$/i.test(err.message) ||
    /^(Bad Request|Not Found|Conflict|Forbidden)$/i.test(err.message);

  if (!generic) {
    return err.message;
  }

  if (action === "create") {
    if (err.status === 404) {
      return "Nie znaleziono wybranego zestawu ani endpointu Live Quiz. Upewnij się, że uruchomiony jest aktualny backend z gałęzi feature/us08-us09.";
    }
    if (err.status === 400) {
      return "Quiz na żywo wymaga co najmniej 4 fiszek w zestawie.";
    }
    if (err.status === 403) {
      return "Brak uprawnień do utworzenia pokoju dla tego zestawu.";
    }
    return err.message;
  }

  if (action === "join") {
    if (err.status === 404) {
      return "Nie znaleziono pokoju o podanym kodzie.";
    }
    if (err.status === 409) {
      return "Nie można dołączyć — nick jest już zajęty lub quiz już się rozpoczął.";
    }
    if (err.status === 400) {
      return "Podaj poprawny kod pokoju oraz nick.";
    }
    return err.message;
  }

  if (err.status === 400) {
    return "Przynajmniej jeden gracz musi dołączyć do pokoju, aby rozpocząć quiz.";
  }
  if (err.status === 403) {
    return "Tylko prowadzący może rozpocząć ten quiz.";
  }
  if (err.status === 404) {
    return "Nie znaleziono pokoju na żywo.";
  }
  if (err.status === 409) {
    return "Quiz już się rozpoczął.";
  }
  return err.message;
}

function ConnectionBadge({ state }: { state: LiveConnectionState }) {
  if (state === "connected") {
    return (
      <Badge variant="secondary" className="gap-1">
        <Wifi className="size-3 text-emerald-600 dark:text-emerald-400" />
        <span>Połączono</span>
      </Badge>
    );
  }
  if (state === "connecting") {
    return (
      <Badge variant="outline" className="gap-1">
        <Wifi className="size-3 animate-pulse" />
        <span>Łączenie...</span>
      </Badge>
    );
  }
  return (
    <Badge variant="destructive" className="gap-1">
      <WifiOff className="size-3" />
      <span>{state === "error" ? "Błąd połączenia" : "Rozłączono"}</span>
    </Badge>
  );
}

export function LiveQuizPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSetId = searchParams.get("setId") ?? "";
  const loggedIn = isLoggedIn();

  // Entry forms state
  const [joinCode, setJoinCode] = useState("");
  const [joinNickname, setJoinNickname] = useState(() =>
    loggedIn ? getUsername() : ""
  );
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const [sets, setSets] = useState<FlashcardSet[]>([]);
  const [selectedSetId, setSelectedSetId] = useState(initialSetId);
  const [isLoadingSets, setIsLoadingSets] = useState(loggedIn);
  const [setsError, setSetsError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Active room state
  const [session, setSession] = useState<LiveSession | null>(null);
  const [lobby, setLobby] = useState<LiveLobby | null>(null);
  const [question, setQuestion] = useState<LiveQuestion | null>(null);
  const [progress, setProgress] = useState<LiveProgress | null>(null);
  const [results, setResults] = useState<LiveResults | null>(null);
  const [connectionState, setConnectionState] =
    useState<LiveConnectionState>("disconnected");
  const [roomError, setRoomError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Question interaction state
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [submittedQuestionNumber, setSubmittedQuestionNumber] = useState<
    number | null
  >(null);

  const socketRef = useRef<LiveRoomConnection | null>(null);

  useEffect(() => {
    if (!loggedIn) {
      setIsLoadingSets(false);
      return;
    }

    let cancelled = false;
    setIsLoadingSets(true);
    setSetsError(null);
    setNeedsReauth(false);

    setsApi
      .getAll()
      .then((loaded) => {
        if (cancelled) return;
        setSets(loaded);
        if (loaded.length > 0) {
          setSelectedSetId((prev) => {
            if (prev && loaded.some((s) => String(s.id) === prev)) {
              return prev;
            }
            return String(loaded[0].id);
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (isSessionExpiredError(err)) {
          setNeedsReauth(true);
          setSetsError("Sesja wygasła. Zaloguj się ponownie.");
        } else {
          setSetsError(
            err instanceof ApiError
              ? err.message
              : "Nie udało się pobrać zestawów fiszek."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingSets(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loggedIn]);

  useEffect(() => {
    const activeCode = session?.code;
    if (!activeCode) {
      socketRef.current = null;
      return;
    }

    const connection = connectLiveRoom(activeCode, {
      onConnectionChange: (state) => {
        setConnectionState(state);
        if (state === "connected") {
          setRoomError(null);
        }
      },
      onLobby: (nextLobby) => {
        setLobby(nextLobby);
      },
      onQuestion: (nextQuestion) => {
        setQuestion(nextQuestion);
        setSelectedOptionId(null);
        setSubmittedQuestionNumber(null);
        setProgress(null);
        setRoomError(null);
        setLobby((prev) =>
          prev && prev.status !== "ACTIVE"
            ? { ...prev, status: "ACTIVE" }
            : prev
        );
      },
      onProgress: (nextProgress) => {
        setProgress(nextProgress);
      },
      onResults: (nextResults) => {
        setResults(nextResults);
        setQuestion(null);
        setSelectedOptionId(null);
        setSubmittedQuestionNumber(null);
        setLobby((prev) =>
          prev ? { ...prev, status: "FINISHED" } : prev
        );
      },
      onError: (message) => {
        setRoomError(message);
      },
    });

    socketRef.current = connection;

    return () => {
      connection.disconnect();
      if (socketRef.current === connection) {
        socketRef.current = null;
      }
    };
  }, [session?.code]);

  function resetRoomState() {
    socketRef.current?.disconnect();
    socketRef.current = null;
    setSession(null);
    setLobby(null);
    setQuestion(null);
    setProgress(null);
    setResults(null);
    setConnectionState("disconnected");
    setRoomError(null);
    setSelectedOptionId(null);
    setSubmittedQuestionNumber(null);
    setCopiedCode(false);
  }

  async function handleCreateRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);

    const numericSetId = Number(selectedSetId);
    if (!Number.isInteger(numericSetId) || numericSetId <= 0) {
      setCreateError("Wybierz zestaw fiszek.");
      return;
    }

    setIsCreating(true);
    try {
      const created = await liveApi.createRoom(numericSetId);
      setLobby(created.lobby);
      setQuestion(null);
      setProgress(null);
      setResults(null);
      setRoomError(null);
      setSession({
        role: "host",
        code: created.code,
        hostToken: created.hostToken,
        nickname: created.lobby.hostNickname,
      });
    } catch (err) {
      if (isSessionExpiredError(err)) {
        setNeedsReauth(true);
        setCreateError("Sesja wygasła. Zaloguj się ponownie.");
      } else {
        setCreateError(
          mapLiveHttpError(
            err,
            "create",
            "Nie udało się utworzyć pokoju na żywo."
          )
        );
      }
    } finally {
      setIsCreating(false);
    }
  }

  async function handleJoinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setJoinError(null);

    const normalizedCode = joinCode.trim().toUpperCase();
    const trimmedNickname = joinNickname.trim();

    if (!normalizedCode) {
      setJoinError("Wpisz kod pokoju.");
      return;
    }
    if (!trimmedNickname) {
      setJoinError("Wpisz swój nick.");
      return;
    }

    setIsJoining(true);
    try {
      const joined = await liveApi.joinRoom(normalizedCode, trimmedNickname);
      setLobby(joined.lobby);
      setQuestion(null);
      setProgress(null);
      setResults(null);
      setRoomError(null);
      setSession({
        role: "player",
        code: joined.lobby.code,
        playerToken: joined.playerToken,
        nickname: trimmedNickname,
      });
    } catch (err) {
      setJoinError(
        mapLiveHttpError(err, "join", "Nie udało się dołączyć do pokoju.")
      );
    } finally {
      setIsJoining(false);
    }
  }

  async function handleStartQuiz() {
    if (!session || session.role !== "host" || isStarting) return;

    setRoomError(null);
    setIsStarting(true);
    try {
      const updatedLobby = await liveApi.startRoom(
        session.code,
        session.hostToken
      );
      setLobby(updatedLobby);
    } catch (err) {
      setRoomError(
        mapLiveHttpError(err, "start", "Nie udało się uruchomić quizu na żywo.")
      );
    } finally {
      setIsStarting(false);
    }
  }

  function handleSubmitAnswer() {
    if (
      !session ||
      session.role !== "player" ||
      !question ||
      selectedOptionId === null ||
      submittedQuestionNumber === question.questionNumber
    ) {
      return;
    }

    const sent = socketRef.current?.sendAnswer({
      playerToken: session.playerToken,
      questionNumber: question.questionNumber,
      optionId: selectedOptionId,
    });

    if (!sent) {
      setRoomError(
        "Brak aktywnego połączenia WebSocket. Poczekaj na wznowienie i spróbuj ponownie."
      );
      return;
    }

    setRoomError(null);
    setSubmittedQuestionNumber(question.questionNumber);
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  const playersCount = lobby?.players.length ?? 0;
  const answeredCount =
    progress && question && progress.questionNumber === question.questionNumber
      ? progress.answeredPlayers
      : 0;
  const totalPlayersForProgress =
    progress && question && progress.questionNumber === question.questionNumber
      ? progress.totalPlayers
      : playersCount;

  const questionProgressPercent = question
    ? Math.round((question.questionNumber / question.totalQuestions) * 100)
    : 0;

  const hasSubmittedCurrent =
    Boolean(question) &&
    submittedQuestionNumber === question?.questionNumber;

  return (
    <div className="min-h-screen bg-background">
      {loggedIn ? (
        <Navbar />
      ) : (
        <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link
              to="/live"
              className="text-lg font-bold tracking-tight"
            >
              Memora
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                to="/login"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                Zaloguj się
              </Link>
            </div>
          </div>
        </header>
      )}

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {!session ? (
          <>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Radio className="size-6 text-quiz" />
                <h1 className="text-2xl font-bold tracking-tight">
                  Quiz na żywo (Live Lobby)
                </h1>
              </div>
              <p className="text-sm text-muted-foreground">
                Dołącz do istniejącego pokoju kodem albo utwórz własny pokój jako
                prowadzący.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="justify-between">
                <CardHeader>
                  <CardTitle className="text-xl">Dołącz do pokoju</CardTitle>
                  <CardDescription>
                    Wpisz kod otrzymany od prowadzącego oraz swój nick.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form
                    id="join-live-form"
                    onSubmit={(e) => void handleJoinRoom(e)}
                    className="space-y-4"
                  >
                    {joinError && (
                      <Alert variant="destructive">
                        <AlertDescription>{joinError}</AlertDescription>
                      </Alert>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="live-code" className="text-sm font-medium">
                        Kod pokoju
                      </label>
                      <Input
                        id="live-code"
                        value={joinCode}
                        onChange={(e) =>
                          setJoinCode(e.target.value.toUpperCase())
                        }
                        placeholder="np. MEMORA42"
                        className="font-mono uppercase tracking-widest"
                        disabled={isJoining}
                        autoComplete="off"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="live-nick" className="text-sm font-medium">
                        Twój nick
                      </label>
                      <Input
                        id="live-nick"
                        value={joinNickname}
                        onChange={(e) => setJoinNickname(e.target.value)}
                        placeholder="np. Janek"
                        disabled={isJoining}
                        maxLength={32}
                      />
                    </div>
                  </form>
                </CardContent>

                <CardFooter className="border-t">
                  <Button
                    type="submit"
                    form="join-live-form"
                    className="w-full"
                    disabled={isJoining}
                  >
                    {isJoining ? "Dołączanie..." : "Dołącz do gry"}
                  </Button>
                </CardFooter>
              </Card>

              <Card className="justify-between">
                <CardHeader>
                  <CardTitle className="text-xl">
                    Utwórz pokój (Prowadzący)
                  </CardTitle>
                  <CardDescription>
                    Wybierz swój zestaw fiszek (min. 4 fiszki) i wygeneruj kod
                    dla uczestników.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {!loggedIn ? (
                    <Alert>
                      <AlertTitle>Wymagane konto</AlertTitle>
                      <AlertDescription className="space-y-3">
                        <p>
                          Tylko zalogowany prowadzący może utworzyć pokój ze
                          swoich zestawów fiszek.
                        </p>
                        <Link
                          to="/login"
                          className={buttonClasses({ size: "sm" })}
                        >
                          Zaloguj się
                        </Link>
                      </AlertDescription>
                    </Alert>
                  ) : isLoadingSets ? (
                    <p className="text-sm text-muted-foreground">
                      Ładowanie Twoich zestawów...
                    </p>
                  ) : setsError ? (
                    <Alert variant="destructive">
                      <AlertDescription className="space-y-2">
                        <p>{setsError}</p>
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
                      </AlertDescription>
                    </Alert>
                  ) : sets.length === 0 ? (
                    <Alert>
                      <AlertTitle>Brak zestawów fiszek</AlertTitle>
                      <AlertDescription className="space-y-3">
                        <p>
                          Utwórz zestaw zawierający co najmniej 4 fiszki, aby
                          zorganizować quiz na żywo.
                        </p>
                        <Link
                          to="/dashboard"
                          className={buttonClasses({ size: "sm" })}
                        >
                          Przejdź do zestawów
                        </Link>
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <form
                      id="create-live-form"
                      onSubmit={(e) => void handleCreateRoom(e)}
                      className="space-y-4"
                    >
                      {createError && (
                        <Alert variant="destructive">
                          <AlertDescription>{createError}</AlertDescription>
                        </Alert>
                      )}

                      <div className="space-y-1.5">
                        <label htmlFor="live-set" className="text-sm font-medium">
                          Zestaw fiszek
                        </label>
                        <select
                          id="live-set"
                          value={selectedSetId}
                          onChange={(e) => {
                            setSelectedSetId(e.target.value);
                            setCreateError(null);
                          }}
                          disabled={isCreating}
                          className="h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {sets.map((set) => (
                            <option
                              key={set.id}
                              value={set.id}
                              className="bg-card text-foreground"
                            >
                              {set.name}
                            </option>
                          ))}
                        </select>
                        <p className="text-xs text-muted-foreground">
                          Wybrany zestaw musi mieć co najmniej 4 fiszki.
                        </p>
                      </div>
                    </form>
                  )}
                </CardContent>

                {loggedIn && sets.length > 0 && !setsError && !isLoadingSets && (
                  <CardFooter className="border-t">
                    <Button
                      type="submit"
                      form="create-live-form"
                      variant="quiz"
                      className="w-full"
                      disabled={isCreating}
                    >
                      {isCreating ? "Tworzenie pokoju..." : "Utwórz pokój"}
                    </Button>
                  </CardFooter>
                )}
              </Card>
            </div>
          </>
        ) : results ? (
          <LiveRankingCard
            results={results}
            setName={lobby?.setName}
            currentNickname={
              session.role === "player" ? session.nickname : null
            }
            loggedIn={loggedIn}
            onReset={resetRoomState}
          />
        ) : question ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold">
                  {lobby?.setName ?? "Quiz na żywo"}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="outline" className="font-mono">
                    {session.code}
                  </Badge>
                  <Badge variant="secondary">
                    {session.role === "host"
                      ? "Prowadzący (podgląd)"
                      : `Gracz: ${session.nickname}`}
                  </Badge>
                  <ConnectionBadge state={connectionState} />
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetRoomState}
              >
                <LogOut className="size-4" />
                <span>Opuść</span>
              </Button>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-medium">
                  Pytanie {question.questionNumber} z {question.totalQuestions}
                </span>
                <Badge variant="secondary">
                  <Users className="size-3" />
                  <span>
                    Odpowiedziało: {answeredCount} / {totalPlayersForProgress}{" "}
                    graczy
                  </span>
                </Badge>
              </div>
              <Progress value={questionProgressPercent} />
            </div>

            {roomError && (
              <Alert variant="destructive">
                <AlertDescription>{roomError}</AlertDescription>
              </Alert>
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
                  {session.role === "host"
                    ? "Widok prowadzącego — uczestnicy odpowiadają na swoich ekranach."
                    : hasSubmittedCurrent
                      ? "Twoja odpowiedź została wysłana. Oczekiwanie na resztę graczy..."
                      : "Wybierz jedną poprawną odpowiedź i wyślij ją w czasie rzeczywistym."}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3">
                {question.options.map((option, index) => {
                  const letter = OPTION_LETTERS[index] ?? String(index + 1);
                  const isSelected = selectedOptionId === option.id;

                  if (session.role === "host") {
                    return (
                      <div
                        key={`${question.questionNumber}-${option.id}`}
                        className="flex items-center gap-3 rounded-lg border bg-muted/20 p-4"
                      >
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                          {letter}
                        </span>
                        <span className="whitespace-pre-wrap text-base">
                          {option.text}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <label
                      key={`${question.questionNumber}-${option.id}`}
                      className={cn(
                        "flex items-center gap-3 rounded-lg border p-4 transition-colors",
                        hasSubmittedCurrent
                          ? "cursor-default opacity-80"
                          : "cursor-pointer hover:bg-accent/50",
                        isSelected &&
                          "border-primary bg-primary/5 ring-1 ring-primary"
                      )}
                    >
                      <input
                        type="radio"
                        name="live-quiz-option"
                        value={option.id}
                        checked={isSelected}
                        disabled={hasSubmittedCurrent}
                        onChange={() => {
                          setSelectedOptionId(option.id);
                          setRoomError(null);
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
                {session.role === "host" ? (
                  <Alert>
                    <AlertDescription>
                      Oczekiwanie na odpowiedzi uczestników ({answeredCount} /{" "}
                      {totalPlayersForProgress}). Po zebraniu wszystkich
                      odpowiedzi pojawi się kolejne pytanie lub ranking końcowy.
                    </AlertDescription>
                  </Alert>
                ) : hasSubmittedCurrent ? (
                  <Alert>
                    <CheckCircle2 className="text-primary" />
                    <AlertDescription>
                      Odpowiedź przesłana! Czekamy na pozostałych uczestników (
                      {answeredCount} / {totalPlayersForProgress}).
                    </AlertDescription>
                  </Alert>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {selectedOptionId === null
                        ? "Wybierz odpowiedź, aby ją wysłać."
                        : "Odpowiedź wybrana — kliknij przycisk, aby wysłać."}
                    </p>
                    <Button
                      type="button"
                      variant="quiz"
                      disabled={
                        selectedOptionId === null ||
                        connectionState !== "connected"
                      }
                      onClick={handleSubmitAnswer}
                    >
                      <CheckCircle2 className="size-4" />
                      <span>Wyślij odpowiedź</span>
                    </Button>
                  </>
                )}
              </CardFooter>
            </Card>
          </div>
        ) : (
          <Card>
            <CardHeader className="border-b pb-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-2xl">
                      Poczekalnia (Lobby)
                    </CardTitle>
                    <ConnectionBadge state={connectionState} />
                  </div>
                  <CardDescription>
                    Zestaw: <strong>{lobby?.setName ?? "—"}</strong> •
                    Prowadzący: <strong>{lobby?.hostNickname ?? "—"}</strong>
                  </CardDescription>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={resetRoomState}
                >
                  <LogOut className="size-4" />
                  <span>Opuść pokój</span>
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              {roomError && (
                <Alert variant="destructive">
                  <AlertDescription>{roomError}</AlertDescription>
                </Alert>
              )}

              <div className="flex flex-col items-center justify-between gap-4 rounded-xl border bg-muted/30 p-5 sm:flex-row">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Kod dołączenia
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-primary">
                    {session.code}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleCopyCode(session.code)}
                >
                  {copiedCode ? (
                    <>
                      <Check className="size-4" />
                      <span>Skopiowano</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" />
                      <span>Kopiuj kod</span>
                    </>
                  )}
                </Button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-2 text-base font-semibold">
                    <Users className="size-4" />
                    <span>Połączeni gracze</span>
                  </h2>
                  <Badge variant="secondary">{playersCount}</Badge>
                </div>

                {playersCount === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                    Brak uczestników w poczekalni. Podaj kod{" "}
                    <span className="font-mono font-semibold text-foreground">
                      {session.code}
                    </span>{" "}
                    graczom, aby mogli dołączyć.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {lobby?.players.map((nickname) => {
                      const isMe =
                        session.role === "player" &&
                        nickname.trim().toLowerCase() ===
                          session.nickname.trim().toLowerCase();

                      return (
                        <Badge
                          key={nickname}
                          variant={isMe ? "default" : "secondary"}
                          className="px-3 py-1 text-sm"
                        >
                          {nickname}
                          {isMe ? " (Ty)" : ""}
                        </Badge>
                      );
                    })}
                  </div>
                )}
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-3 border-t sm:flex-row sm:items-center sm:justify-between">
              {session.role === "host" ? (
                <>
                  <p className="text-xs text-muted-foreground">
                    {playersCount === 0
                      ? "Co najmniej 1 uczestnik musi dołączyć, aby rozpocząć quiz."
                      : "Wszyscy gotowi? Kliknij Start, aby wysłać pierwsze pytanie."}
                  </p>
                  <Button
                    type="button"
                    variant="quiz"
                    disabled={
                      playersCount === 0 ||
                      isStarting ||
                      connectionState !== "connected"
                    }
                    onClick={() => void handleStartQuiz()}
                  >
                    <Play className="size-4" />
                    <span>{isStarting ? "Uruchamianie..." : "Start"}</span>
                  </Button>
                </>
              ) : (
                <Alert>
                  <Radio className="text-quiz" />
                  <AlertDescription>
                    Oczekiwanie na rozpoczęcie quizu przez prowadzącego...
                  </AlertDescription>
                </Alert>
              )}
            </CardFooter>
          </Card>
        )}
      </main>
    </div>
  );
}
