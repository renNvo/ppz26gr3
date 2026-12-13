import { History, Layers, LogOut, Radio } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { clearAuth, getUsername } from "@/api";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const username = getUsername();
  const isSetsSection =
    location.pathname === "/dashboard" ||
    location.pathname === "/sets" ||
    location.pathname.startsWith("/sets/");

  function handleLogout() {
    clearAuth();
    navigate("/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="text-lg font-bold tracking-tight">
            Memora
          </Link>

          <nav aria-label="Nawigacja główna" className="flex items-center gap-1">
            <NavLink
              to="/dashboard"
              className={() =>
                cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isSetsSection
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )
              }
            >
              <Layers className="size-4" />
              <span>Zestawy</span>
            </NavLink>

            <NavLink
              to="/history"
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )
              }
            >
              <History className="size-4" />
              <span>Moje postępy</span>
            </NavLink>

            <NavLink
              to="/live"
              className={({ isActive }) =>
                cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )
              }
            >
              <Radio className="size-4" />
              <span>Quiz na żywo</span>
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {username}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="size-4" />
            <span>Wyloguj</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
