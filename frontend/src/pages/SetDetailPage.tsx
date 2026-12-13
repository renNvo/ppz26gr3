import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ClipboardCheck,
  Download,
  GraduationCap,
  Pencil,
  Plus,
  Radio,
  Trash2,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ApiError, flashcardsApi, setsApi } from "@/api";
import { ExportSetDialog } from "@/components/ExportSetDialog";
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
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Textarea } from "@/components/ui/input";
import type { Flashcard, FlashcardSet } from "@/types";

export function SetDetailPage() {
  const { setId } = useParams<{ setId: string }>();
  const numericSetId = Number(setId);

  const [currentSet, setCurrentSet] = useState<FlashcardSet | null>(null);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editFront, setEditFront] = useState("");
  const [editBack, setEditBack] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const [isEditingSet, setIsEditingSet] = useState(false);
  const [editSetName, setEditSetName] = useState("");
  const [editSetDescription, setEditSetDescription] = useState("");
  const [editSetError, setEditSetError] = useState<string | null>(null);
  const [isSavingSet, setIsSavingSet] = useState(false);

  const [flashcardToDelete, setFlashcardToDelete] = useState<Flashcard | null>(null);
  const [isDeletingCard, setIsDeletingCard] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    setIsEditingSet(false);
    setEditSetError(null);

    if (!Number.isInteger(numericSetId) || numericSetId <= 0) {
      setError("Nieprawidłowy identyfikator zestawu.");
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    Promise.all([
      setsApi.getById(numericSetId),
      flashcardsApi.getAll(numericSetId),
    ])
      .then(([loadedSet, loadedCards]) => {
        if (cancelled) return;
        setCurrentSet(loadedSet);
        setFlashcards(loadedCards);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Nie udało się pobrać danych zestawu."
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [numericSetId]);

  async function handleAddFlashcard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddError(null);

    const trimmedFront = front.trim();
    const trimmedBack = back.trim();
    if (!trimmedFront || !trimmedBack) {
      setAddError("Przód oraz tył fiszki nie mogą być puste.");
      return;
    }

    setIsAdding(true);
    try {
      const created = await flashcardsApi.create(numericSetId, {
        front: trimmedFront,
        back: trimmedBack,
      });
      setFlashcards((prev) => [...prev, created]);
      setFront("");
      setBack("");
    } catch (err) {
      setAddError(
        err instanceof ApiError ? err.message : "Nie udało się dodać fiszki."
      );
    } finally {
      setIsAdding(false);
    }
  }

  function startEditing(card: Flashcard) {
    setEditingId(card.id);
    setEditFront(card.front);
    setEditBack(card.back);
    setEditError(null);
  }

  async function handleSaveEdit(flashcardId: number) {
    const trimmedFront = editFront.trim();
    const trimmedBack = editBack.trim();
    if (!trimmedFront || !trimmedBack) {
      setEditError("Przód oraz tył fiszki nie mogą być puste.");
      return;
    }

    try {
      const updated = await flashcardsApi.update(numericSetId, flashcardId, {
        front: trimmedFront,
        back: trimmedBack,
      });
      setFlashcards((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setEditingId(null);
    } catch (err) {
      setEditError(
        err instanceof ApiError
          ? err.message
          : "Nie udało się zapisać zmian fiszki."
      );
    }
  }

  function startEditingSet() {
    if (!currentSet) return;
    setEditSetName(currentSet.name);
    setEditSetDescription(currentSet.description ?? "");
    setEditSetError(null);
    setIsEditingSet(true);
  }

  async function handleSaveSetDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentSet) return;
    setEditSetError(null);

    const trimmedName = editSetName.trim();
    if (!trimmedName) {
      setEditSetError("Nazwa zestawu nie może być pusta.");
      return;
    }

    setIsSavingSet(true);
    try {
      const updated = await setsApi.update(currentSet.id, {
        name: trimmedName,
        description: editSetDescription.trim() || null,
      });
      setCurrentSet(updated);
      setIsEditingSet(false);
    } catch (err) {
      setEditSetError(
        err instanceof ApiError ? err.message : "Nie udało się zapisać zestawu."
      );
    } finally {
      setIsSavingSet(false);
    }
  }

  async function handleConfirmDeleteFlashcard() {
    if (!flashcardToDelete) return;

    setIsDeletingCard(true);
    try {
      await flashcardsApi.delete(numericSetId, flashcardToDelete.id);
      setFlashcards((prev) =>
        prev.filter((item) => item.id !== flashcardToDelete.id)
      );
      setFlashcardToDelete(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Nie udało się usunąć fiszki."
      );
      setFlashcardToDelete(null);
    } finally {
      setIsDeletingCard(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          <span>Wróć do zestawów</span>
        </Link>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Ładowanie zestawu...</p>
        ) : error || !currentSet ? (
          <Card>
            <CardContent>
              <p className="text-sm text-destructive">
                {error ?? "Nie znaleziono zestawu."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {isEditingSet ? (
              <Card>
                <CardHeader>
                  <CardTitle>Edytuj zestaw</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveSetDetails} className="space-y-4">
                    {editSetError && (
                      <p className="text-sm font-medium text-destructive">
                        {editSetError}
                      </p>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="edit-set-name" className="text-sm font-medium">
                        Nazwa zestawu
                      </label>
                      <Input
                        id="edit-set-name"
                        value={editSetName}
                        onChange={(e) => setEditSetName(e.target.value)}
                        placeholder="np. Angielski B2"
                        disabled={isSavingSet}
                        autoFocus
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="edit-set-desc" className="text-sm font-medium">
                        Opis (opcjonalny)
                      </label>
                      <Textarea
                        id="edit-set-desc"
                        rows={3}
                        value={editSetDescription}
                        onChange={(e) => setEditSetDescription(e.target.value)}
                        placeholder="Krótki opis zestawu..."
                        disabled={isSavingSet}
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setIsEditingSet(false);
                          setEditSetError(null);
                        }}
                        disabled={isSavingSet}
                      >
                        Anuluj
                      </Button>
                      <Button type="submit" disabled={isSavingSet}>
                        {isSavingSet ? "Zapisywanie..." : "Zapisz zmiany"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight">
                      {currentSet.name}
                    </h1>
                    <Badge variant="secondary">{flashcards.length} fiszek</Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={startEditingSet}
                    >
                      <Pencil className="size-3.5" />
                      <span>Edytuj</span>
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {currentSet.description || "Brak opisu zestawu"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {flashcards.length > 0 ? (
                    <Link
                      to={`/sets/${currentSet.id}/study`}
                      className={buttonClasses({ size: "sm" })}
                    >
                      <GraduationCap className="size-4" />
                      <span>Rozpocznij naukę</span>
                    </Link>
                  ) : (
                    <span
                      className="inline-flex"
                      title="Dodaj co najmniej 1 fiszkę"
                    >
                      <Button size="sm" disabled>
                        <GraduationCap className="size-4" />
                        <span>Rozpocznij naukę</span>
                      </Button>
                    </span>
                  )}

                  {flashcards.length >= 4 ? (
                    <>
                      <Link
                        to={`/sets/${currentSet.id}/quiz`}
                        className={buttonClasses({ variant: "quiz", size: "sm" })}
                      >
                        <ClipboardCheck className="size-4" />
                        <span>Rozpocznij quiz</span>
                      </Link>
                      <Link
                        to={`/live?setId=${currentSet.id}`}
                        className={buttonClasses({ variant: "secondary", size: "sm" })}
                      >
                        <Radio className="size-4" />
                        <span>Quiz na żywo</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <span
                        className="inline-flex"
                        title="Quiz wymaga co najmniej 4 fiszek w zestawie"
                      >
                        <Button variant="quiz" size="sm" disabled>
                          <ClipboardCheck className="size-4" />
                          <span>Rozpocznij quiz</span>
                        </Button>
                      </span>
                      <span
                        className="inline-flex"
                        title="Quiz na żywo wymaga co najmniej 4 fiszek w zestawie"
                      >
                        <Button variant="secondary" size="sm" disabled>
                          <Radio className="size-4" />
                          <span>Quiz na żywo</span>
                        </Button>
                      </span>
                    </>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsExportOpen(true)}
                  >
                    <Download className="size-4" />
                    <span>Eksportuj</span>
                  </Button>
                </div>
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Dodaj nową fiszkę</CardTitle>
                <CardDescription>
                  Aby uruchomić quiz, zestaw musi zawierać co najmniej 4 fiszki.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddFlashcard} className="space-y-4">
                  {addError && (
                    <p className="text-sm font-medium text-destructive">
                      {addError}
                    </p>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="card-front" className="text-sm font-medium">
                        Przód fiszki (pytanie)
                      </label>
                      <Textarea
                        id="card-front"
                        rows={3}
                        value={front}
                        onChange={(e) => setFront(e.target.value)}
                        placeholder="np. apple"
                        disabled={isAdding}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="card-back" className="text-sm font-medium">
                        Tył fiszki (odpowiedź)
                      </label>
                      <Textarea
                        id="card-back"
                        rows={3}
                        value={back}
                        onChange={(e) => setBack(e.target.value)}
                        placeholder="np. jabłko"
                        disabled={isAdding}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" disabled={isAdding}>
                      <Plus className="size-4" />
                      <span>{isAdding ? "Dodawanie..." : "Dodaj fiszkę"}</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Lista fiszek</h2>

              {flashcards.length === 0 ? (
                <Card className="border-dashed text-center">
                  <CardContent className="py-10">
                    <p className="text-sm text-muted-foreground">
                      Ten zestaw nie ma jeszcze żadnych fiszek.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {flashcards.map((card, index) => (
                    <Card key={card.id}>
                      <CardHeader>
                        <Badge variant="secondary">#{index + 1}</Badge>
                      </CardHeader>

                      <CardContent>
                        {editingId === card.id ? (
                          <div className="space-y-3">
                            {editError && (
                              <p className="text-sm font-medium text-destructive">
                                {editError}
                              </p>
                            )}
                            <div className="grid gap-4 md:grid-cols-2">
                              <Textarea
                                rows={3}
                                value={editFront}
                                onChange={(e) => setEditFront(e.target.value)}
                              />
                              <Textarea
                                rows={3}
                                value={editBack}
                                onChange={(e) => setEditBack(e.target.value)}
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <p className="text-xs font-semibold uppercase text-muted-foreground">
                                Przód
                              </p>
                              <p className="mt-1 whitespace-pre-wrap text-sm">
                                {card.front}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-semibold uppercase text-muted-foreground">
                                Tył
                              </p>
                              <p className="mt-1 whitespace-pre-wrap text-sm">
                                {card.back}
                              </p>
                            </div>
                          </div>
                        )}
                      </CardContent>

                      <CardFooter className="justify-end gap-2 border-t">
                        {editingId === card.id ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingId(null)}
                            >
                              Anuluj
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => void handleSaveEdit(card.id)}
                            >
                              Zapisz
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => startEditing(card)}
                            >
                              <Pencil className="size-3.5" />
                              <span>Edytuj</span>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setFlashcardToDelete(card)}
                            >
                              <Trash2 className="size-3.5" />
                              <span>Usuń</span>
                            </Button>
                          </>
                        )}
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <ConfirmDialog
        open={flashcardToDelete !== null}
        title="Usunąć fiszkę?"
        description="Czy na pewno chcesz usunąć tę fiszkę? Tej operacji nie można cofnąć."
        confirmLabel="Usuń fiszkę"
        isLoading={isDeletingCard}
        onCancel={() => {
          if (!isDeletingCard) setFlashcardToDelete(null);
        }}
        onConfirm={handleConfirmDeleteFlashcard}
      />

      <ExportSetDialog
        open={isExportOpen}
        onOpenChange={setIsExportOpen}
        set={currentSet}
        initialFlashcards={flashcards}
      />
    </div>
  );
}
