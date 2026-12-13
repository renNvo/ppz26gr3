import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, authApi, saveAuth } from "@/api";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function LoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setError("Podaj nazwę użytkownika oraz hasło.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await authApi.login(trimmedUsername, password);
      saveAuth(response.token, trimmedUsername);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 0 || err.status >= 500)) {
        setError(err.message);
      } else {
        setError("Nieprawidłowa nazwa użytkownika lub hasło.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <p className="text-sm font-semibold text-primary">Memora</p>
          <CardTitle className="text-2xl">Zaloguj się</CardTitle>
          <CardDescription>
            Wpisz swoje dane, aby przejść do swoich zestawów fiszek.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="login-username" className="text-sm font-medium">
                Nazwa użytkownika
              </label>
              <Input
                id="login-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="np. jan_kowalski"
                disabled={isSubmitting}
                autoComplete="username"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="text-sm font-medium">
                Hasło
              </label>
              <Input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Wpisz hasło"
                disabled={isSubmitting}
                autoComplete="current-password"
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Logowanie..." : "Zaloguj się"}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              Nie masz konta?{" "}
              <Link to="/register" className="font-medium text-primary hover:underline">
                Zarejestruj się
              </Link>
            </p>

            <p className="text-center text-xs text-muted-foreground">
              Masz kod pokoju?{" "}
              <Link to="/live" className="font-medium text-primary hover:underline">
                Dołącz do quizu na żywo
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
