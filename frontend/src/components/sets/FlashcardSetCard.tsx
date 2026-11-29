import { FolderOpen, GraduationCap, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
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
          <Link
            to={`/sets/${set.id}`}
            className="rounded-xs hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {set.name}
          </Link>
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

      <CardFooter className="flex-col items-stretch gap-2 border-t pt-4">
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="flex-1">
            <Link
              to={`/sets/${set.id}/study`}
              aria-label={`Rozpocznij naukę zestawu ${set.name}`}
            >
              <GraduationCap className="size-4" />
              <span>Ucz się</span>
            </Link>
          </Button>

          <Button asChild variant="secondary" size="sm" className="flex-1">
            <Link
              to={`/sets/${set.id}`}
              aria-label={`Otwórz zestaw ${set.name}`}
            >
              <FolderOpen className="size-4" />
              <span>Otwórz</span>
            </Link>
          </Button>
        </div>

        <div className="flex items-center justify-end gap-2">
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
        </div>
      </CardFooter>
    </Card>
  );
}
