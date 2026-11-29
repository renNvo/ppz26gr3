import { Eye, EyeOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { StudyFlashcard } from "@/types/study";

interface StudyCardProps {
  flashcard: StudyFlashcard;
  position: number;
  total: number;
  isAnswerRevealed: boolean;
  onToggleAnswer: () => void;
}

export function StudyCard({
  flashcard,
  position,
  total,
  isAnswerRevealed,
  onToggleAnswer,
}: StudyCardProps) {
  return (
    <Card className="flex min-h-[320px] flex-col justify-between shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">Pytanie</Badge>
          {isAnswerRevealed && (
            <Badge variant="outline">Odpowiedź odkryta</Badge>
          )}
        </div>
        <Badge
          variant="outline"
          aria-label={`Fiszka ${position} z ${total}`}
        >
          #{position}
        </Badge>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-center gap-6 py-8">
        <div className="space-y-2 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Pytanie
          </p>
          <p className="whitespace-pre-wrap break-words text-xl font-semibold leading-relaxed text-foreground sm:text-2xl">
            {flashcard.front}
          </p>
        </div>

        {isAnswerRevealed ? (
          <>
            <Separator />
            <div className="rounded-xl border bg-accent/40 p-5 text-center animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Odpowiedź
              </p>
              <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-foreground sm:text-lg">
                {flashcard.back}
              </p>
            </div>
          </>
        ) : (
          <p className="text-center text-sm text-muted-foreground">
            Spróbuj przypomnieć sobie odpowiedź, a następnie ją odkryj.
          </p>
        )}
      </CardContent>

      <CardFooter className="justify-center border-t pt-4">
        <Button
          type="button"
          variant={isAnswerRevealed ? "outline" : "default"}
          onClick={onToggleAnswer}
        >
          {isAnswerRevealed ? (
            <>
              <EyeOff className="size-4" />
              <span>Ukryj odpowiedź</span>
            </>
          ) : (
            <>
              <Eye className="size-4" />
              <span>Pokaż odpowiedź</span>
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}
