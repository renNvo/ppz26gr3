import { ArrowLeft, CheckCircle2, Layers, RotateCcw } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface StudyCompletedCardProps {
  setId: number;
  setName: string;
  totalFlashcards: number;
  onRestart: () => void;
}

export function StudyCompletedCard({
  setId,
  setName,
  totalFlashcards,
  onRestart,
}: StudyCompletedCardProps) {
  return (
    <Card className="bg-card">
      <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CheckCircle2 className="size-8" />
        </div>

        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          Sesja nauki zakończona!
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Przejrzano wszystkie fiszki z zestawu „{setName}” ({totalFlashcards}).
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" onClick={onRestart}>
            <RotateCcw className="size-4" />
            <span>Powtórz zestaw</span>
          </Button>

          <Button asChild variant="outline">
            <Link to={`/sets/${setId}`}>
              <ArrowLeft className="size-4" />
              <span>Wróć do zestawu</span>
            </Link>
          </Button>

          <Button asChild variant="ghost">
            <Link to="/dashboard">
              <Layers className="size-4" />
              <span>Moje zestawy</span>
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
