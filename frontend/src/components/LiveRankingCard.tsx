import { Award, Crown, Medal, RotateCcw, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { LivePlayerResult, LiveResults } from "@/types";

interface LiveRankingCardProps {
  results: LiveResults;
  setName?: string;
  currentNickname?: string | null;
  loggedIn: boolean;
  onReset: () => void;
}

const PODIUM_META: Record<
  number,
  {
    label: string;
    cardClass: string;
    iconClass: string;
    heightClass: string;
  }
> = {
  1: {
    label: "1. miejsce",
    cardClass:
      "border-amber-500/70 bg-amber-500/12 text-foreground dark:border-amber-400/60 dark:bg-amber-400/12",
    iconClass: "text-amber-600 dark:text-amber-400",
    heightClass: "sm:min-h-44",
  },
  2: {
    label: "2. miejsce",
    cardClass:
      "border-slate-500/60 bg-slate-500/10 text-foreground dark:border-slate-400/60 dark:bg-slate-400/12",
    iconClass: "text-slate-600 dark:text-slate-300",
    heightClass: "sm:min-h-36",
  },
  3: {
    label: "3. miejsce",
    cardClass:
      "border-orange-600/60 bg-orange-500/10 text-foreground dark:border-orange-400/60 dark:bg-orange-400/12",
    iconClass: "text-orange-700 dark:text-orange-400",
    heightClass: "sm:min-h-32",
  },
};

function PodiumIcon({ rank }: { rank: number }) {
  const iconClass = PODIUM_META[rank]?.iconClass ?? "text-muted-foreground";
  if (rank === 1) return <Crown className={cn("size-7", iconClass)} />;
  if (rank === 2) return <Medal className={cn("size-6", iconClass)} />;
  return <Award className={cn("size-6", iconClass)} />;
}

export function LiveRankingCard({
  results,
  setName,
  currentNickname,
  loggedIn,
  onReset,
}: LiveRankingCardProps) {
  const sortedRanking = [...results.ranking].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    return a.rank - b.rank;
  });

  const normalizedMe = currentNickname?.trim().toLowerCase() ?? "";
  const isCurrentPlayer = (nickname: string) =>
    Boolean(normalizedMe) && nickname.trim().toLowerCase() === normalizedMe;

  const myResult = sortedRanking.find((row) => isCurrentPlayer(row.nickname));

  const topThree = sortedRanking.slice(0, 3);
  const podiumOrder: LivePlayerResult[] =
    topThree.length >= 2
      ? [topThree[1], topThree[0], ...(topThree[2] ? [topThree[2]] : [])]
      : topThree;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-quiz/15 text-quiz">
            <Trophy className="size-7" />
          </div>
          <CardTitle className="text-2xl font-bold">
            Quiz na żywo zakończony!
          </CardTitle>
          <CardDescription className="flex flex-wrap items-center justify-center gap-2">
            {setName && <span>Zestaw: {setName}</span>}
            <Badge variant="outline">Pokój {results.code}</Badge>
            <Badge variant="secondary">
              {results.totalQuestions} pytań
            </Badge>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {myResult && (
            <div className="rounded-xl border border-primary/40 bg-primary/5 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                Twój wynik końcowy
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-muted-foreground">Pozycja</p>
                  <p className="text-2xl font-bold">#{myResult.rank}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Nick</p>
                  <p className="truncate text-lg font-semibold">
                    {myResult.nickname}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Punkty</p>
                  <p className="text-2xl font-bold text-primary">
                    {myResult.points} / {results.totalQuestions} pkt
                  </p>
                </div>
              </div>
            </div>
          )}

          {podiumOrder.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-center text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Podium
              </h2>
              <div
                className={cn(
                  "grid items-end gap-3",
                  podiumOrder.length === 1
                    ? "mx-auto max-w-xs grid-cols-1"
                    : podiumOrder.length === 2
                      ? "mx-auto max-w-xl sm:grid-cols-2"
                      : "sm:grid-cols-3"
                )}
              >
                {podiumOrder.map((player) => {
                  const meta = PODIUM_META[player.rank] ?? PODIUM_META[3];
                  const mine = isCurrentPlayer(player.nickname);
                  return (
                    <div
                      key={`${player.rank}-${player.nickname}`}
                      className={cn(
                        "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center",
                        meta.cardClass,
                        meta.heightClass,
                        mine && "ring-2 ring-primary"
                      )}
                    >
                      <PodiumIcon rank={player.rank} />
                      <Badge variant={player.rank === 1 ? "default" : "secondary"}>
                        {meta.label}
                      </Badge>
                      <p className="max-w-full truncate text-base font-bold">
                        {player.nickname}
                      </p>
                      <p className="text-sm font-semibold">
                        {player.points} / {results.totalQuestions} pkt
                      </p>
                      {mine && <Badge variant="outline">Ty</Badge>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Pełny ranking uczestników
            </h2>
            {sortedRanking.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Brak wyników do wyświetlenia.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Miejsce</TableHead>
                    <TableHead>Nick</TableHead>
                    <TableHead className="text-right">Punkty</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedRanking.map((player) => {
                    const mine = isCurrentPlayer(player.nickname);
                    const isTopThree = player.rank >= 1 && player.rank <= 3;

                    return (
                      <TableRow
                        key={`${player.rank}-${player.nickname}`}
                        className={cn(mine && "bg-primary/10 hover:bg-primary/15")}
                      >
                        <TableCell className="font-semibold">
                          <div className="inline-flex items-center gap-2">
                            <span>#{player.rank}</span>
                            {isTopThree && (
                              <Badge
                                variant={player.rank === 1 ? "default" : "secondary"}
                              >
                                Top {player.rank}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="inline-flex items-center gap-2">
                            <span>{player.nickname}</span>
                            {mine && <Badge variant="outline">Ty</Badge>}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {player.points} / {results.totalQuestions} pkt
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap justify-center gap-2 border-t">
          <Button type="button" onClick={onReset}>
            <RotateCcw className="size-4" />
            <span>Nowy quiz na żywo</span>
          </Button>

          {loggedIn ? (
            <Link
              to="/dashboard"
              className={buttonClasses({ variant: "outline" })}
            >
              Wróć do zestawów
            </Link>
          ) : (
            <Link to="/login" className={buttonClasses({ variant: "outline" })}>
              Zaloguj się
            </Link>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
