import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Field } from "@/features/football/shared";
import { pageHead } from "@/features/football/queries";
import { BrandLogo } from "@/features/football/brand-logo";
export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Redefinir senha", "Escolha uma nova senha para sua conta no BoraFut FC."),
  component: ResetPage,
});
function ResetPage() {
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("type") === "recovery") {
      setRecovery(true);
      sessionStorage.setItem("resenha-recovery", "1");
    } else if (sessionStorage.getItem("resenha-recovery") === "1") setRecovery(true);
  }, []);
  return (
    <section className="auth-page">
      <BrandLogo className="auth-logo" />
      <h1 className="page-title">Nova senha. Mesmo time.</h1>
      {!recovery ? (
        <>
          <p className="page-description">Abra o link de recuperação enviado ao seu email.</p>
          <Button asChild className="mt-6">
            <Link to="/auth">Voltar para entrar</Link>
          </Button>
        </>
      ) : (
        <form
          className="modal-body mt-6"
          onSubmit={async (e) => {
            e.preventDefault();
            if (password !== confirm) {
              setStatus("As senhas não conferem.");
              return;
            }
            setBusy(true);
            const { error } = await supabase.auth.updateUser({ password });
            setBusy(false);
            setStatus(error ? error.message : "Senha atualizada! Você pode voltar para a partida.");
            if (!error) sessionStorage.removeItem("resenha-recovery");
          }}
        >
          <Field label="Nova senha">
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field label="Confirmar senha">
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy}>
            Salvar nova senha
          </Button>
          {status && (
            <p role="status" className="auth-status">
              {status}
            </p>
          )}
          <Button variant="link" asChild>
            <Link to="/">Ir para a partida</Link>
          </Button>
        </form>
      )}
    </section>
  );
}
