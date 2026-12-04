import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  CircleDot,
  Shuffle,
  Star,
  ChartNoAxesColumnIncreasing,
  Swords,
  LogOut,
  ChevronDown,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useFootball } from "./context";
import { BrandLogo } from "./brand-logo";
import { Welcome } from "./welcome";
import type { ReactNode } from "react";
const tabs = [
  { to: "/" as const, label: "Partida", icon: CircleDot },
  { to: "/sorteio" as const, label: "Sorteio", icon: Shuffle },
  { to: "/avaliacoes" as const, label: "Avaliações", icon: Star },
  { to: "/ranking" as const, label: "Ranking", icon: ChartNoAxesColumnIncreasing },
  { to: "/financeiro" as const, label: "Financeiro", icon: Wallet },
  { to: "/desafios" as const, label: "Desafios (Contra)", shortLabel: "Contra", icon: Swords },
];
export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, me, demo, loading } = useFootball();
  const open = ["/auth", "/convite", "/reset-password"].includes(location.pathname);
  const gated = !open && demo && location.pathname !== "/desafios";
  const client = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await client.cancelQueries();
    client.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  function navigation() {
    return tabs.map((t) => (
      <Link
        key={t.to}
        to={t.to}
        className={`nav-link${location.pathname === t.to ? " active" : ""}`}
      >
        <t.icon />
        <span className="nav-label">{t.label}</span>
        <span className="nav-short-label">{"shortLabel" in t ? t.shortLabel : t.label}</span>
      </Link>
    ));
  }
  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <BrandLogo className="brand-mark" decorative />
            <span className="brand-name">
              BoraFut<span> FC</span>
            </span>
          </Link>
          {!gated && (
            <nav aria-label="Navegação principal" className="top-nav">
              {navigation()}
            </nav>
          )}
          <div className="account-area">
            {user ? (
              <>
                <span className="account-avatar">
                  {(me?.nickname ?? user.email ?? "J").slice(0, 2).toUpperCase()}
                </span>
                <span className="desktop-only text-xs">{me?.nickname ?? "Minha conta"}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={signOut}
                  aria-label="Sair da conta"
                  title="Sair da conta"
                >
                  <LogOut />
                </Button>
              </>
            ) : (
              <Button variant="outline" size="sm" asChild>
                <Link to="/auth">
                  Entrar <ChevronDown />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>
      <main className="app-main">
        {gated ? <Welcome loading={loading} /> : children}
        <footer className="app-footer">
          <span className="footer-brand"><BrandLogo className="footer-logo" decorative />BORAFUT FC</span>
          <span>Dentro de campo, juntos. ⚽</span>
        </footer>
      </main>
      {!gated && (
        <nav aria-label="Navegação móvel" className="bottom-nav">
          {navigation()}
        </nav>
      )}
    </>
  );
}
