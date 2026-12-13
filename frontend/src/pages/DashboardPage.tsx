import { useEffect, useState, type FormEvent } from "react";
import {
  ClipboardCheck,
  Download,
  FolderOpen,
  GraduationCap,
  Plus,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, clearAuth, isSessionExpiredError, setsApi } from "@/api";
import { ExportSetDialog } from "@/components/ExportSetDialog";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input, Textarea } from "@/components/ui/input";
import type { FlashcardSet } from "@/types";

export function DashboardPage() {
  const navigate = useNavigate();

  const [sets, setSets] = useState<FlashcardSet[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);

  const [isFormVisible, setIsFormVisible] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [setToDelete, setSetToDelete] = useState<FlashcardSet | null>(null);
  const [isDeletingSet, setIsDeletingSet] = useState(false);
  const [setToExport, setSetToExport] = useState<FlashcardSet | null>(null);

  async function loadSets() {
    setIsLoading(true);
    setError(null);
    setNeedsReauth(false);

    try {
      const data = await setsApi.getAll();
      setSets(data);
    } catch (err) {
      if (isSessionExpiredError(err)) {
        setNeedsReauth(true);
        setError("Sesja wygasła. Zaloguj się ponownie.");
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Nie udało się pobrać zestawów.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadSets();
  }, []);

  function openCreateForm() {
    setName("");
    setDescription("");
    setFormError(null);
    setIsFormVisible(true);
  }

  function closeForm() {
    setIsFormVisible(false);
    setFormError(null);
  }

  async function handleSaveSet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Nazwa zestawu nie może być pusta.");
      return;
    }

    const payload = {
      name: trimmedName,
      description: description.trim() || null,
    };

    setIsSaving(true);
    try {
      const created = await setsApi.create(payload);
      setSets((prev) => [...prev, created]);
      closeForm();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Nie udało się zapisać zestawu."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDeleteSet() {
    if (!setToDelete) return;

    setIsDeletingSet(true);
    try {
      await setsApi.delete(setToDelete.id);
      setSets((prev) => prev.filter((item) => item.id !== setToDelete.id));
      setSetToDelete(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Nie udało się usunąć zestawu."
      );
      setSetToDelete(null);
    } finally {
      setIsDeletingSet(false);
    }
  }

  const query = search.trim().toLowerCase();
  const filteredSets = query
    ? sets.filter(
        (set) =>
          set.name.toLowerCase().includes(query) ||
          (set.description ?? "").toLowerCase().includes(query)
      )
    : sets;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight">Moje zestawy</h1>
            {!isLoading && sets.length > 0 && (
              <Badge variant="secondary">{sets.length}</Badge>
            )}
          </div>

          <Button type="button" onClick={openCreateForm}>
            <Plus className="size-4" />
            <span>Nowy zestaw</span>
          </Button>
        </div>

        {isFormVisible && (
          <Card>
            <CardHeader>
              <CardTitle>Nowy zestaw fiszek</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSet} className="space-y-4">
                {formError && (
                  <p className="text-sm font-medium text-destructive">
                    {formError}
                  </p>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="set-name" className="text-sm font-medium">
                    Nazwa zestawu
                  </label>
                  <Input
                    id="set-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="np. Angielski B2"
                    disabled={isSaving}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="set-desc" className="text-sm font-medium">
                    Opis (opcjonalny)
                  </label>
                  <Textarea
                    id="set-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Krótki opis zestawu..."
                    disabled={isSaving}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeForm}
                    disabled={isSaving}
                  >
                    Anuluj
                  </Button>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving ? "Zapisywanie..." : "Utwórz zestaw"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {sets.length > 0 && (
          <div className="max-w-md">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Szukaj zestawu po nazwie lub opisie..."
            />
          </div>
        )}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Ładowanie zestawów...</p>
        ) : error ? (
          <Card>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-destructive">{error}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => void loadSets()}>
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
              </div>
            </CardContent>
          </Card>
        ) : sets.length === 0 ? (
          <Card className="border-dashed text-center">
            <CardContent className="py-12">
              <p className="font-semibold">
                Nie masz jeszcze żadnych zestawów fiszek
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Utwórz pierwszy zestaw, aby rozpocząć naukę i quizy.
              </p>
              <Button className="mt-4" onClick={openCreateForm}>
                <Plus className="size-4" />
                <span>Utwórz zestaw</span>
              </Button>
            </CardContent>
          </Card>
        ) : filteredSets.length === 0 ? (
          <Card className="border-dashed text-center">
            <CardContent className="py-10">
              <p className="text-sm text-muted-foreground">
                Brak zestawów pasujących do zapytania „{search.trim()}”.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSets.map((set) => (
              <Card key={set.id} className="justify-between">
                <CardHeader className="flex-row items-start justify-between gap-2">
                  <CardTitle className="min-w-0 text-lg leading-snug">
                    <Link
                      to={`/sets/${set.id}`}
                      className="break-words hover:underline"
                    >
                      {set.name}
                    </Link>
                  </CardTitle>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0 text-muted-foreground hover:text-foreground"
                      aria-label={`Eksportuj zestaw ${set.name}`}
                      title="Eksportuj zestaw"
                      onClick={() => setSetToExport(set)}
                    >
                      <Download className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Usuń zestaw ${set.name}`}
                      title="Usuń zestaw"
                      onClick={() => setSetToDelete(set)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="flex-1">
                  <p className="text-sm text-muted-foreground">
                    {set.description || "Brak opisu"}
                  </p>
                </CardContent>

                <CardFooter className="gap-2 border-t">
                  <Link
                    to={`/sets/${set.id}/study`}
                    className={buttonClasses({ size: "sm", className: "flex-1" })}
                  >
                    <GraduationCap className="size-4" />
                    <span>Ucz się</span>
                  </Link>
                  <Link
                    to={`/sets/${set.id}/quiz`}
                    className={buttonClasses({
                      variant: "quiz",
                      size: "sm",
                      className: "flex-1",
                    })}
                  >
                    <ClipboardCheck className="size-4" />
                    <span>Quiz</span>
                  </Link>
                  <Link
                    to={`/sets/${set.id}`}
                    className={buttonClasses({
                      variant: "outline",
                      size: "sm",
                      className: "flex-1",
                    })}
                  >
                    <FolderOpen className="size-4" />
                    <span>Otwórz</span>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={setToDelete !== null}
        title="Usunąć zestaw?"
        description={`Czy na pewno chcesz usunąć zestaw „${setToDelete?.name ?? ""}”? Tej operacji nie można cofnąć — wszystkie fiszki w tym zestawie również zostaną usunięte.`}
        confirmLabel="Usuń zestaw"
        isLoading={isDeletingSet}
        onCancel={() => {
          if (!isDeletingSet) setSetToDelete(null);
        }}
        onConfirm={handleConfirmDeleteSet}
      />

      <ExportSetDialog
        open={setToExport !== null}
        onOpenChange={(open) => {
          if (!open) setSetToExport(null);
        }}
        set={setToExport}
      />
    </div>
  );
}
