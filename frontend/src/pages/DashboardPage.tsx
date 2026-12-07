import { useEffect, useState, type FormEvent } from "react";
import {
  CircleHelp,
  FolderOpen,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, clearAuth, setsApi } from "@/api";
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
  const [editingSet, setEditingSet] = useState<FlashcardSet | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function loadSets() {
    setIsLoading(true);
    setError(null);
    setNeedsReauth(false);

    try {
      const data = await setsApi.getAll();
      setSets(data);
    } catch (err) {
      if (err instanceof ApiError) {
        const unauthorized =
          err.status === 401 ||
          err.status === 403 ||
          (err.status === 404 && /user not found/i.test(err.message));
        setNeedsReauth(unauthorized);
        setError(
          unauthorized
            ? "Sesja wygasła. Zaloguj się ponownie."
            : err.message
        );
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
    setEditingSet(null);
    setName("");
    setDescription("");
    setFormError(null);
    setIsFormVisible(true);
  }

  function openEditForm(set: FlashcardSet) {
    setEditingSet(set);
    setName(set.name);
    setDescription(set.description ?? "");
    setFormError(null);
    setIsFormVisible(true);
  }

  function closeForm() {
    setIsFormVisible(false);
    setEditingSet(null);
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
      if (editingSet) {
        const updated = await setsApi.update(editingSet.id, payload);
        setSets((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      } else {
        const created = await setsApi.create(payload);
        setSets((prev) => [...prev, created]);
      }
      closeForm();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Nie udało się zapisać zestawu."
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteSet(set: FlashcardSet) {
    if (!window.confirm(`Czy na pewno chcesz usunąć zestaw „${set.name}”?`)) {
      return;
    }

    try {
      await setsApi.delete(set.id);
      setSets((prev) => prev.filter((item) => item.id !== set.id));
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Nie udało się usunąć zestawu."
      );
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
              <CardTitle>
                {editingSet ? "Edytuj zestaw" : "Nowy zestaw fiszek"}
              </CardTitle>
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
                    {isSaving
                      ? "Zapisywanie..."
                      : editingSet
                        ? "Zapisz zmiany"
                        : "Utwórz zestaw"}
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
                <CardHeader>
                  <CardTitle className="text-lg">
                    <Link to={`/sets/${set.id}`} className="hover:underline">
                      {set.name}
                    </Link>
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex-1">
                  <p className="text-sm text-muted-foreground">
                    {set.description || "Brak opisu"}
                  </p>
                </CardContent>

                <CardFooter className="flex-col items-stretch gap-2 border-t">
                  <div className="flex gap-2">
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
                        variant: "secondary",
                        size: "sm",
                        className: "flex-1",
                      })}
                    >
                      <CircleHelp className="size-4" />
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
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditForm(set)}
                    >
                      <Pencil className="size-3.5" />
                      <span>Edytuj</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => void handleDeleteSet(set)}
                    >
                      <Trash2 className="size-3.5" />
                      <span>Usuń</span>
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
