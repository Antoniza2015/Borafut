import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useFootball } from "@/features/football/context";
import { positions } from "@/features/football/domain";
import { Field } from "@/features/football/shared";
import { pageHead } from "@/features/football/queries";
import { BrandLogo } from "@/features/football/brand-logo";
export const Route = createFileRoute("/convite")({
  validateSearch: z.object({ code: z.string().optional() }),
  head: () =>
    pageHead("Convite para a pelada", "Entre no seu grupo do BoraFut FC com um código de convite."),
  component: InvitePage,
});
function InvitePage() {
  const app = useFootball();
  const search = Route.useSearch();
  const [code, setCode] = useState(search.code ?? "");
  const [name, setName] = useState("");
  const [position, setPosition] = useState<string>("Meio-Campo");
  const [level, setLevel] = useState(3);
  const navigate = useNavigate();
  return (
    <section className="auth-page">
      <BrandLogo className="auth-logo" />
      <span className="eyebrow">
        <Users />
        Convite para jogar
      </span>
      <h1 className="page-title">Tem vaga no BoraFut.</h1>
      {!app.user ? (
        <>
          <p className="page-description">
            Entre ou cadastre-se e volte a este convite para participar do grupo.
          </p>
          <Button className="mt-6" asChild>
            <Link to="/auth" search={{ code }}>
              Entrar ou cadastrar
            </Link>
          </Button>
        </>
      ) : (
        <form
          className="modal-body mt-6"
          onSubmit={async (e) => {
            e.preventDefault();
            const success = await app.run(async () => {
              const { data, error } = await supabase.rpc("join_group", {
                p_code: code,
                p_nickname: name,
                p_position: position,
                p_level: level,
              });
              if (error) throw new Error(error.message);
              app.select(data);
              await app.refresh();
            });
            if (success) await navigate({ to: "/" });
          }}
        >
          <Field label="Código de convite">
            <input required value={code} onChange={(e) => setCode(e.target.value)} />
          </Field>
          <Field label="Apelido">
            <input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Posição">
            <select value={position} onChange={(e) => setPosition(e.target.value)}>
              {positions.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="Nível inicial">
            <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n} estrelas
                </option>
              ))}
            </select>
          </Field>
          <Button type="submit" disabled={app.busy}>
            Entrar no grupo
          </Button>
        </form>
      )}
    </section>
  );
}
