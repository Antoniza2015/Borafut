import { useState, useEffect, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { ArrowRight } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useFootball } from "@/features/football/context";
import { Field } from "@/features/football/shared";
import { pageHead } from "@/features/football/queries";
import { BrandLogo } from "@/features/football/brand-logo";
export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ code: z.string().optional() }),
  head: () =>
    pageHead(
      "Entrar",
      "Entre ou crie sua conta no BoraFut FC para organizar seu grupo e participar da pelada.",
    ),
  component: AuthPage,
});
function AuthPage() {
  const search = Route.useSearch();
  const { user } = useFootball();
  const [signup, setSignup] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const destination = search.code
    ? { to: "/convite" as const, search: { code: search.code } }
    : { to: "/" as const };
  useEffect(() => {
    if (user && search.code)
      navigate({ to: "/convite", search: { code: search.code }, replace: true });
  }, [user, search.code, navigate]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    try {
      if (forgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (error) throw error;
        setMessage("Enviamos um link para redefinir sua senha. Confira seu email.");
      } else if (signup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo:
              window.location.origin +
              (search.code ? `/auth?code=${encodeURIComponent(search.code)}` : ""),
            data: { display_name: name },
          },
        });
        if (error) throw error;
        if (!data.session)
          setMessage("Conta criada! Confira seu email e confirme seu cadastro antes de entrar.");
        else await navigate(destination);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate(destination);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível entrar.");
    } finally {
      setPending(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setError("");
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri:
        window.location.origin +
        (search.code ? `/auth?code=${encodeURIComponent(search.code)}` : ""),
    });
    if (result.error) setError(result.error.message);
    else if (!result.redirected) await navigate(destination);
  }
  return (
    <section className="auth-page">
      <BrandLogo className="auth-logo" />
      <span className="eyebrow">BoraFut FC</span>
      <h1 className="page-title">
        {user
          ? "Você já está no BoraFut."
          : forgot
            ? "De volta ao jogo."
            : signup
              ? "Entre para o BoraFut."
              : "Bom te ver por aqui."}
      </h1>
      <p className="page-description">
        {user
          ? user.email
          : forgot
            ? "Receba um link para recuperar sua senha."
            : "Seu grupo, seus jogos, seu BoraFut."}
      </p>
      {user ? (
        <div className="modal-body mt-6">
          <Button asChild>
            <Link to="/">
              Ir para a partida <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <form onSubmit={submit}>
            {signup && !forgot && (
              <Field label="Nome">
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </Field>
            )}
            <Field label="Email">
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="voce@email.com"
              />
            </Field>
            {!forgot && (
              <Field label="Senha">
                <input
                  required
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={signup ? "new-password" : "current-password"}
                  placeholder="Pelo menos 8 caracteres"
                />
              </Field>
            )}
            {error && (
              <p role="alert" className="auth-error">
                {error}
              </p>
            )}
            <Button type="submit" disabled={pending}>
              {pending
                ? "Aguarde…"
                : forgot
                  ? "Enviar link"
                  : signup
                    ? "Criar minha conta"
                    : "Entrar"}
              <ArrowRight />
            </Button>
          </form>
          {message && (
            <p role="status" className="auth-status">
              {message}
            </p>
          )}
          {!forgot && (
            <>
              <Button
                variant="link"
                className="text-muted-foreground text-xs w-full"
                onClick={() => setForgot(true)}
              >
                Esqueci minha senha
              </Button>
              <div className="panel-divider" />
              <div className="auth-providers">
                <Button
                  variant="outline"
                  className="google-provider h-10"
                  onClick={() => social("google")}
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Continuar com Google
                </Button>
                <Button variant="outline" className="h-10" onClick={() => social("lovable")}>
                  <LovableMark />
                  Continuar com Lovable
                </Button>
              </div>
            </>
          )}
          <Button
            variant="link"
            className="w-full text-xs"
            onClick={() => {
              setSignup(!signup);
              setForgot(false);
              setError("");
              setMessage("");
            }}
          >
            {forgot
              ? "Voltar para entrar"
              : signup
                ? "Já tenho conta · Entrar"
                : "Ainda não tenho conta · Cadastrar"}
          </Button>
        </>
      )}
    </section>
  );
}
