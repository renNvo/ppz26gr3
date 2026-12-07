import { useEffect, useState } from "react";
import { ArrowLeft, History } from "lucide-react";
import { Link } from "react-router-dom";
import { ApiError, quizApi } from "@/api";
import { Navbar } from "@/components/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { QuizHistoryItem } from "@/types";

function formatCompletedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("pl-PL", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getScoreVariant(scorePercent: number) {
  if (scorePercent >= 70) return "default";
  if (scorePercent >= 40) return "secondary";
  return "destructive";
}

export function HistoryPage() {
  const [history, setHistory] = useState<QuizHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    quizApi
      .getHistory()
      .then((data) => {
        if (!cancelled) setHistory(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Nie udało się pobrać historii wyników."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const attempts = history.length;
  const averagePercent =
    attempts > 0
      ? Math.round(
          history.reduce((sum, item) => sum + item.scorePercent, 0) / attempts
        )
      : 0;
  const bestPercent =
    attempts > 0 ? Math.max(...history.map((item) => item.scorePercent)) : 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Moje postępy</h1>
            <p className="text-sm text-muted-foreground">
              Chronologiczna lista ukończonych quizów przypisana do Twojego konta.
            </p>
          </div>

          <Link
            to="/dashboard"
            className={buttonClasses({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="size-4" />
            <span>Wróć do zestawów</span>
          </Link>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Ładowanie historii...</p>
        ) : error ? (
          <Card>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReloadKey((n) => n + 1)}
              >
                Spróbuj ponownie
              </Button>
            </CardContent>
          </Card>
        ) : history.length === 0 ? (
          <Card className="border-dashed text-center">
            <CardContent className="space-y-3 py-12">
              <History className="mx-auto size-10 text-muted-foreground" />
              <p className="font-semibold">
                Nie masz jeszcze żadnych ukończonych quizów
              </p>
              <p className="text-sm text-muted-foreground">
                Wybierz zestaw z co najmniej 4 fiszkami i rozwiąż quiz, aby
                zobaczyć swoje wyniki.
              </p>
              <Link to="/dashboard" className={buttonClasses()}>
                Przejdź do zestawów
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardDescription>Liczba podejść</CardDescription>
                  <CardTitle className="text-2xl font-bold">{attempts}</CardTitle>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <CardDescription>Średni wynik</CardDescription>
                  <CardTitle className="text-2xl font-bold">
                    {averagePercent}%
                  </CardTitle>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <CardDescription>Najlepszy wynik</CardDescription>
                  <CardTitle className="text-2xl font-bold text-primary">
                    {bestPercent}%
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader className="border-b pb-4">
                <CardTitle>Historia podejść</CardTitle>
                <CardDescription>
                  Od najnowszych do najstarszych wyników.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Zestaw</TableHead>
                      <TableHead>Data ukończenia</TableHead>
                      <TableHead>Wynik punktowy</TableHead>
                      <TableHead className="text-right">
                        Wynik procentowy
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((item) => (
                      <TableRow key={item.quizId}>
                        <TableCell className="font-medium">
                          {item.setName}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatCompletedDate(item.completedAt)}
                        </TableCell>
                        <TableCell>
                          {item.pointsEarned} / {item.maxPoints} pkt
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={getScoreVariant(item.scorePercent)}>
                            {item.scorePercent}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
