import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useFootball } from "./context";
import { BrandLogo } from "./brand-logo";
import { Field } from "./shared";
import { positions } from "./domain";

export function Welcome({ loading }: { loading: boolean }) {
  const app = useFootball();
  const [join, setJoin] = useState(false);
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [position, setPosition] = useState<string>("Meio-Campo");
  const [level, setLevel] = useState(3);
  async function save(e: FormEvent) {
    e.preventDefault();
    await app.run(async () => {
      const result = join
        ? await supabase.rpc("join_group", { p_code: name.trim(), p_nickname: nickname, p_position: position, p_level: level })
        : await supabase.rpc("create_group", { p_name: name, p_nickname: nickname, p_position: position, p_level: level });
      if (result.error) throw new Error(result.error.message);
      app.select(result.data);
      toast.success(join ? "Você entrou no grupo!" : "Grupo criado!");
    });
  }
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 py-10 text-center">
      <BrandLogo className="auth-logo" />
      {loading ? (
        <p className="text-muted-foreground">Carregando seus grupos…</p>
      ) : !app.user ? (
        <>
          <h1 className="text-3xl font-bold">Bem-vindo ao BoraFut FC</h1>
          <p className="text-muted-foreground">
            Entre na sua conta para confirmar presença, sortear times e ver os rankings da sua pelada.
          </p>
          <Button asChild size="lg">
            <Link to="/auth">Entrar ou cadastrar</Link>
          </Button>
          <Button variant="link" asChild><Link to="/desafios">Ver Desafios (Contra) · Exemplo</Link></Button>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold">Crie ou entre em um grupo</h1>
          <p className="text-muted-foreground">Você ainda não participa de nenhuma pelada.</p>
          <form onSubmit={save} className="modal-body w-full text-left">
            <div className="segmented">
              <Button type="button" variant="ghost" data-active={!join} onClick={() => setJoin(false)}>
                Criar grupo
              </Button>
              <Button type="button" variant="ghost" data-active={join} onClick={() => setJoin(true)}>
                Tenho um convite
              </Button>
            </div>
            <Field label={join ? "Código de convite" : "Nome do grupo"}>
              <input required minLength={3} value={name} onChange={(e) => setName(e.target.value)} placeholder={join ? "Cole o código" : "Ex.: Pelada de Quinta"} />
            </Field>
            <Field label="Apelido">
              <input required minLength={2} value={nickname} onChange={(e) => setNickname(e.target.value)} />
            </Field>
            <Field label="Posição principal">
              <select value={position} onChange={(e) => setPosition(e.target.value)}>
                {positions.map((p) => <option key={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Nível técnico inicial">
              <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{"★".repeat(n)} · {n}</option>)}
              </select>
            </Field>
            <Button disabled={app.busy} type="submit">
              <ShieldCheck />
              {join ? "Entrar no grupo" : "Criar grupo"}
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
