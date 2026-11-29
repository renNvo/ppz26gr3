import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  GraduationCap,
  Layers,
  LogIn,
  PlusCircle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { DeleteFlashcardDialog } from "@/components/flashcards/DeleteFlashcardDialog";
import { FlashcardForm } from "@/components/flashcards/FlashcardForm";
import { FlashcardFormDialog } from "@/components/flashcards/FlashcardFormDialog";
import { FlashcardItemCard } from "@/components/flashcards/FlashcardItemCard";
import { FlashcardListSkeleton } from "@/components/flashcards/FlashcardListSkeleton";
import { Navbar } from "@/components/layout/Navbar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { ApiError, flashcardSetsApi, flashcardsApi } from "@/lib/api";
import type { Flashcard, FlashcardPayload } from "@/types/flashcard";
import type { FlashcardSet } from "@/types/flashcardSet";

interface LoadErrorState {
  message: string;
  requiresReauth: boolean;
  isNotFound: boolean;
}

function getSetLoadErrorState(error: unknown): LoadErrorState {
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
    message: "Nie udało się pobrać danych zestawu fiszek.",
    requiresReauth: false,
    isNotFound: false,
  };
}

export function SetDetailPage() {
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

  const [currentSet, setCurrentSet] = useState<FlashcardSet | null>(null);
  const [availableSets, setAvailableSets] = useState<FlashcardSet[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadErrorState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [editingFlashcard, setEditingFlashcard] = useState<Flashcard | null>(
    null
  );
  const [deletingFlashcard, setDeletingFlashcard] = useState<Flashcard | null>(
    null
  );

  const fetchData = useCallback(async () => {
    if (numericSetId === null) {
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
      const [loadedSet, loadedFlashcards, allSets] = await Promise.all([
        flashcardSetsApi.getById(numericSetId),
        flashcardsApi.getAll(numericSetId),
        flashcardSetsApi.getAll().catch(() => null),
      ]);

      setCurrentSet(loadedSet);
      setFlashcards(loadedFlashcards);

      if (allSets && allSets.length > 0) {
        const hasCurrent = allSets.some((item) => item.id === loadedSet.id);
        setAvailableSets(hasCurrent ? allSets : [loadedSet, ...allSets]);
      } else {
        setAvailableSets([loadedSet]);
      }
    } catch (error) {
      setLoadError(getSetLoadErrorState(error));
    } finally {
      setIsLoading(false);
    }
  }, [numericSetId]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const indexedFlashcards = useMemo(() => {
    const withPosition = flashcards.map((card, index) => ({
      card,
      position: index,
    }));

    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) {
      return withPosition;
    }

    return withPosition.filter(
      ({ card }) =>
        card.front.toLowerCase().includes(normalizedQuery) ||
        card.back.toLowerCase().includes(normalizedQuery)
    );
  }, [flashcards, searchQuery]);

  function handleReauth() {
    logout();
    navigate("/login", { replace: true });
  }

  async function handleCreateFlashcard(
    targetSetId: number,
    payload: FlashcardPayload
  ) {
    const created = await flashcardsApi.create(targetSetId, payload);

    if (targetSetId === numericSetId) {
      setFlashcards((prev) => [...prev, created]);
      toast.success("Dodano nową fiszkę do zestawu.");
      return;
    }

    const targetSetName =
      availableSets.find((item) => item.id === targetSetId)?.name ??
      "wybranego zestawu";
    toast.success(`Dodano fiszkę do zestawu „${targetSetName}”.`);
  }

  async function handleEditFlashcard(
    _setId: number,
    payload: FlashcardPayload
  ) {
    if (!editingFlashcard || numericSetId === null) return;

    const updated = await flashcardsApi.update(
      numericSetId,
      editingFlashcard.id,
      payload
    );
    setFlashcards((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    toast.success("Zaktualizowano fiszkę.");
  }

  async function handleDeleteConfirm(flashcard: Flashcard) {
    if (numericSetId === null) return;

    await flashcardsApi.delete(numericSetId, flashcard.id);
    setFlashcards((prev) => prev.filter((item) => item.id !== flashcard.id));
    toast.success("Usunięto fiszkę.");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/dashboard">Moje zestawy</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>
                {currentSet?.name ?? "Szczegóły zestawu"}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {isLoading ? (
          <div className="space-y-8">
            <div className="space-y-2">
              <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
              <div className="h-4 w-80 animate-pulse rounded-md bg-muted" />
            </div>
            <FlashcardListSkeleton />
          </div>
        ) : loadError || !currentSet ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Nie udało się załadować zestawu</AlertTitle>
            <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>
                {loadError?.message ?? "Nie udało się pobrać danych zestawu."}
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
                    onClick={() => void fetchData()}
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
        ) : (
          <div className="space-y-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {currentSet.name}
                  </h1>
                  <Badge
                    variant="secondary"
                    aria-label={`Liczba fiszek: ${flashcards.length}`}
                  >
                    {flashcards.length}
                  </Badge>
                </div>
                {currentSet.description ? (
                  <p className="max-w-2xl text-sm text-muted-foreground">
                    {currentSet.description}
                  </p>
                ) : (
                  <p className="text-sm italic text-muted-foreground/70">
                    Brak opisu zestawu
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {flashcards.length > 0 ? (
                  <Button asChild size="sm">
                    <Link to={`/sets/${currentSet.id}/study`}>
                      <GraduationCap className="size-4" />
                      <span>Rozpocznij naukę</span>
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    disabled
                    title="Dodaj przynajmniej jedną fiszkę, aby rozpocząć naukę"
                  >
                    <GraduationCap className="size-4" />
                    <span>Rozpocznij naukę</span>
                  </Button>
                )}

                <Button asChild variant="outline" size="sm">
                  <Link to="/dashboard">
                    <ArrowLeft className="size-4" />
                    <span>Wróć do zestawów</span>
                  </Link>
                </Button>
              </div>
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <PlusCircle className="size-5 text-primary" />
                  <CardTitle>Dodaj fiszkę</CardTitle>
                </div>
                <CardDescription>
                  Wpisz treść przodu i tyłu fiszki oraz wybierz zestaw, do
                  którego ma zostać przypisana.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FlashcardForm
                  sets={availableSets}
                  defaultSetId={currentSet.id}
                  showSetSelector
                  layout="two-column"
                  submitLabel="Dodaj fiszkę"
                  resetOnSuccess
                  onSubmit={handleCreateFlashcard}
                />
              </CardContent>
            </Card>

            <section aria-labelledby="flashcards-heading" className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2
                  id="flashcards-heading"
                  className="text-lg font-semibold tracking-tight"
                >
                  Lista fiszek
                </h2>

                {flashcards.length > 0 && (
                  <div className="relative w-full sm:max-w-xs">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="text"
                      aria-label="Szukaj fiszek"
                      placeholder="Szukaj po przodzie lub tyle..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pr-9 pl-9"
                    />
                    {searchQuery && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setSearchQuery("")}
                        aria-label="Wyczyść wyszukiwanie"
                        className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3.5" />
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {flashcards.length === 0 ? (
                <Card className="border-dashed bg-card/60">
                  <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                    <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Layers className="size-6" />
                    </div>
                    <h3 className="text-base font-semibold tracking-tight">
                      Ten zestaw nie ma jeszcze żadnych fiszek
                    </h3>
                    <p className="mt-1 max-w-md text-sm text-muted-foreground">
                      Skorzystaj z formularza powyżej, aby dodać pierwszą fiszkę
                      do tego zestawu.
                    </p>
                  </CardContent>
                </Card>
              ) : indexedFlashcards.length === 0 ? (
                <Card className="border-dashed bg-card/60">
                  <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
                    <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <Search className="size-6" />
                    </div>
                    <h3 className="text-base font-semibold tracking-tight">
                      Brak pasujących fiszek
                    </h3>
                    <p className="mt-1 max-w-md text-sm text-muted-foreground">
                      Nie znaleziono fiszek pasujących do zapytania „
                      {searchQuery.trim()}”.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-5"
                      onClick={() => setSearchQuery("")}
                    >
                      Wyczyść wyszukiwanie
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {indexedFlashcards.map(({ card, position }) => (
                    <FlashcardItemCard
                      key={card.id}
                      flashcard={card}
                      index={position}
                      onEdit={setEditingFlashcard}
                      onDelete={setDeletingFlashcard}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <FlashcardFormDialog
        open={Boolean(editingFlashcard)}
        onOpenChange={(open) => {
          if (!open) setEditingFlashcard(null);
        }}
        mode="edit"
        initialFlashcard={editingFlashcard}
        onSubmit={handleEditFlashcard}
      />

      <DeleteFlashcardDialog
        flashcard={deletingFlashcard}
        open={Boolean(deletingFlashcard)}
        onOpenChange={(open) => {
          if (!open) setDeletingFlashcard(null);
        }}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
