import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { FlashcardSet } from "@/types/flashcardSet";

interface FlashcardSetCardProps {
  set: FlashcardSet;
  onEdit: (set: FlashcardSet) => void;
  onDelete: (set: FlashcardSet) => void;
}

export function FlashcardSetCard({
  set,
  onEdit,
  onDelete,
}: FlashcardSetCardProps) {
  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader>
        <CardTitle className="line-clamp-2 break-words text-lg leading-snug">
          {set.name}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1">
        {set.description ? (
          <p className="line-clamp-3 break-words text-sm text-muted-foreground">
            {set.description}
          </p>
        ) : (
          <p className="text-sm italic text-muted-foreground/70">Brak opisu</p>
        )}
      </CardContent>

      <CardFooter className="justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onEdit(set)}
          aria-label={`Edytuj zestaw ${set.name}`}
        >
          <Pencil className="size-4" />
          <span>Edytuj</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onDelete(set)}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Usuń zestaw ${set.name}`}
        >
          <Trash2 className="size-4" />
          <span>Usuń</span>
        </Button>
      </CardFooter>
    </Card>
  );
}
