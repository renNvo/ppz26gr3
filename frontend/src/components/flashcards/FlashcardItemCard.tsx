import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Flashcard } from "@/types/flashcard";

interface FlashcardItemCardProps {
  flashcard: Flashcard;
  index: number;
  onEdit: (flashcard: Flashcard) => void;
  onDelete: (flashcard: Flashcard) => void;
}

export function FlashcardItemCard({
  flashcard,
  index,
  onEdit,
  onDelete,
}: FlashcardItemCardProps) {
  const position = index + 1;

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <Badge variant="secondary" aria-label={`Fiszka numer ${position}`}>
          #{position}
        </Badge>
      </CardHeader>

      <CardContent className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-start">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Przód
          </p>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
            {flashcard.front}
          </p>
        </div>

        <Separator orientation="vertical" className="hidden h-full sm:block" />
        <Separator orientation="horizontal" className="sm:hidden" />

        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Tył
          </p>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
            {flashcard.back}
          </p>
        </div>
      </CardContent>

      <CardFooter className="justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onEdit(flashcard)}
          aria-label={`Edytuj fiszkę ${position}`}
        >
          <Pencil className="size-4" />
          <span>Edytuj</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onDelete(flashcard)}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Usuń fiszkę ${position}`}
        >
          <Trash2 className="size-4" />
          <span>Usuń</span>
        </Button>
      </CardFooter>
    </Card>
  );
}
