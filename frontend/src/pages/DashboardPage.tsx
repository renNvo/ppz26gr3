import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Layers,
  LogIn,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { FlashcardFormDialog } from "@/components/flashcards/FlashcardFormDialog";
import { Navbar } from "@/components/layout/Navbar";
import { DeleteFlashcardSetDialog } from "@/components/sets/DeleteFlashcardSetDialog";
import { FlashcardSetCard } from "@/components/sets/FlashcardSetCard";
import { FlashcardSetFormDialog } from "@/components/sets/FlashcardSetFormDialog";
import { FlashcardSetListSkeleton } from "@/components/sets/FlashcardSetListSkeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { ApiError, flashcardSetsApi, flashcardsApi } from "@/lib/api";
import type { FlashcardPayload } from "@/types/flashcard";
import type { FlashcardSet, FlashcardSetPayload } from "@/types/flashcardSet";

interface LoadErrorState {
  message: string;
  requiresReauth: boolean;
}

function getLoadErrorState(error: unknown): LoadErrorState {
  if (error instanceof ApiError) {
    const requiresReauth =
      error.status === 401 ||
      error.status === 403 ||
      (error.status === 404 && /user not found/i.test(error.message));

    return {
      message: requiresReauth
        ? "Twoja sesja wygasła lub konto nie zostało znalezione. Zaloguj się ponownie."
        : error.message,
      requiresReauth,
    };
  }

  return {
    message: "Nie udało się pobrać listy zestawów fiszek.",
    requiresReauth: false,
  };
}

export function DashboardPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [sets, setSets] = useState<FlashcardSet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadErrorState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editingSet, setEditingSet] = useState<FlashcardSet | null>(null);

  const [deletingSet, setDeletingSet] = useState<FlashcardSet | null>(null);
  const [isAddFlashcardOpen, setIsAddFlashcardOpen] = useState(false);

  const fetchSets = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const data = await flashcardSetsApi.getAll();
      setSets(data);
    } catch (error) {
      setLoadError(getLoadErrorState(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSets();
  }, [fetchSets]);

  const filteredSets = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return sets;

    return sets.filter((set) => {
      const nameMatch = set.name.toLowerCase().includes(normalizedQuery);
      const descriptionMatch = (set.description ?? "")
        .toLowerCase()
        .includes(normalizedQuery);
      return nameMatch || descriptionMatch;
    });
  }, [sets, searchQuery]);

  function openCreateDialog() {
    setFormMode("create");
    setEditingSet(null);
    setIsFormOpen(true);
  }

  function openEditDialog(set: FlashcardSet) {
    setFormMode("edit");
    setEditingSet(set);
    setIsFormOpen(true);
  }

  function handleReauth() {
    logout();
    navigate("/login", { replace: true });
  }

  async function handleFormSubmit(payload: FlashcardSetPayload) {
    if (formMode === "edit" && editingSet) {
      const updated = await flashcardSetsApi.update(editingSet.id, payload);
      setSets((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      toast.success(`Zaktualizowano zestaw „${updated.name}”.`);
      return;
    }

    const created = await flashcardSetsApi.create(payload);
    setSets((prev) => [...prev, created]);
    toast.success(`Utworzono zestaw „${created.name}”.`);
  }

  async function handleDeleteConfirm(set: FlashcardSet) {
    await flashcardSetsApi.delete(set.id);
    setSets((prev) => prev.filter((item) => item.id !== set.id));
    toast.success(`Usunięto zestaw „${set.name}”.`);
  }

  async function handleCreateFlashcard(
    setId: number,
    payload: FlashcardPayload
  ) {
    await flashcardsApi.create(setId, payload);
    const targetName =
      sets.find((item) => item.id === setId)?.name ?? "wybranego zestawu";
    toast.success(`Dodano fiszkę do zestawu „${targetName}”.`);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Moje zestawy
              </h1>
              {!isLoading && !loadError && sets.length > 0 && (
                <Badge variant="secondary" aria-label={`Liczba zestawów: ${sets.length}`}>
                  {sets.length}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Zarządzaj swoimi zestawami fiszek i rozpocznij codzienną naukę.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isLoading && !loadError && sets.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddFlashcardOpen(true)}
              >
                <PlusCircle className="size-4" />
                <span>Dodaj fiszkę</span>
              </Button>
            )}
            <Button type="button" onClick={openCreateDialog}>
              <Plus className="size-4" />
              <span>Utwórz nowy zestaw</span>
            </Button>
          </div>
        </div>

        {!isLoading && !loadError && sets.length > 0 && (
          <div className="relative mb-6 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              aria-label="Szukaj zestawów"
              placeholder="Szukaj po nazwie lub opisie..."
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

        {isLoading ? (
          <FlashcardSetListSkeleton />
        ) : loadError ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Nie udało się załadować zestawów</AlertTitle>
            <AlertDescription className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>{loadError.message}</span>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchSets()}
                >
                  <RefreshCw className="size-4" />
                  <span>Spróbuj ponownie</span>
                </Button>
                {loadError.requiresReauth && (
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
        ) : sets.length === 0 ? (
          <Card className="border-dashed bg-card/60">
            <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <Layers className="size-7" />
              </div>

              <h2 className="text-lg font-semibold tracking-tight">
                Nie masz jeszcze żadnych zestawów fiszek
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
                Utwórz swój pierwszy zestaw fiszek, aby rozpocząć naukę i wygodnie
                utrwalać materiał.
              </p>

              <Button type="button" className="mt-6" onClick={openCreateDialog}>
                <Plus className="size-4" />
                <span>Utwórz nowy zestaw</span>
              </Button>
            </CardContent>
          </Card>
        ) : filteredSets.length === 0 ? (
          <Card className="border-dashed bg-card/60">
            <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Search className="size-6" />
              </div>
              <h2 className="text-base font-semibold tracking-tight">
                Brak pasujących zestawów
              </h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Nie znaleziono zestawów pasujących do zapytania „{searchQuery.trim()}”.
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSets.map((set) => (
              <FlashcardSetCard
                key={set.id}
                set={set}
                onEdit={openEditDialog}
                onDelete={setDeletingSet}
              />
            ))}
          </div>
        )}
      </main>

      <FlashcardSetFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        mode={formMode}
        initialSet={editingSet}
        onSubmit={handleFormSubmit}
      />

      <DeleteFlashcardSetDialog
        set={deletingSet}
        open={Boolean(deletingSet)}
        onOpenChange={(open) => {
          if (!open) setDeletingSet(null);
        }}
        onConfirm={handleDeleteConfirm}
      />

      <FlashcardFormDialog
        open={isAddFlashcardOpen}
        onOpenChange={setIsAddFlashcardOpen}
        mode="create"
        sets={sets}
        defaultSetId={sets[0]?.id ?? null}
        onSubmit={handleCreateFlashcard}
      />
    </div>
  );
}
