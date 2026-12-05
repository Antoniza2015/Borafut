import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ShieldCheck, UserPlus, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useFootball } from "./context";
import { BrandLogo } from "./brand-logo";
import { Field } from "./shared";
import { positions } from "./domain";
import { OpenMatchesView } from "./open-matches-view";

export function Welcome({ loading }: { loading: boolean }) {
  const app = useFootball();
  const [mode, setMode] = useState<"avulso" | "create" | "join">("avulso");
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [position, setPosition] = useState<string>("Meio-Campo");
  const [level, setLevel] = useState(3);
  const [city, setCity] = useState("Santos");
  const [phone, setPhone] = useState("");
  const [avulsoSaved, setAvulsoSaved] = useState(false);

  useEffect(() => {
    if (!app.user) return;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", app.user.id)
      .single()
      .then(({ data }) => {
        if (!data) return;
        const p = data as Record<string, unknown>;
        if (typeof p["display_name"] === "string" && p["display_name"] !== "Jogador") {
          setNickname(p["display_name"]);
        }
        if (typeof p["preferred_position"] === "string") setPosition(p["preferred_position"]);
        if (typeof p["skill_level"] === "number") setLevel(p["skill_level"]);
        if (typeof p["city"] === "string" && p["city"]) setCity(p["city"]);
        if (typeof p["phone"] === "string") setPhone(p["phone"]);
        if (p["is_avulso"] === true) setAvulsoSaved(true);
      });
  }, [app.user]);

  async function saveGroup(e: FormEvent) {
    e.preventDefault();
    await app.run(async () => {
      const result =
        mode === "join"
          ? await supabase.rpc("join_group", {
              p_code: name.trim(),
              p_nickname: nickname,
              p_position: position,
              p_level: level,
            })
          : await supabase.rpc("create_group", {
              p_name: name,
              p_nickname: nickname,
              p_position: position,
              p_level: level,
            });
      if (result.error) throw new Error(result.error.message);
      app.select(result.data);
      toast.success(mode === "join" ? "Você entrou no grupo!" : "Grupo criado!");
    });
  }

  async function saveAvulsoProfile(e: FormEvent) {
    e.preventDefault();
    if (!app.user) return;
    await app.run(async () => {
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: nickname.trim(),
          is_avulso: true,
          preferred_position: position,
          skill_level: level,
          city: city.trim() || "Santos",
          phone: phone.trim(),
        } as never)
        .eq("id", app.user!.id);
      if (error) throw new Error(error.message);
      setAvulsoSaved(true);
      toast.success("Perfil de jogador avulso ativado!");
    });
  }

  return (
    <section className="mx-auto flex max-w-lg flex-col items-center gap-4 py-10 text-center">
      <BrandLogo className="auth-logo" />
      {loading ? (
        <p className="text-muted-foreground">Carregando seus grupos…</p>
      ) : !app.user ? (
        <>
          <h1 className="text-3xl font-bold">Bem-vindo ao BoraFut FC</h1>
          <p className="text-muted-foreground">
            Entre na sua conta para confirmar presença, sortear times ou jogar como avulso.
          </p>
          <Button asChild size="lg">
            <Link to="/auth">Entrar ou cadastrar</Link>
          </Button>
          
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold">Como você quer jogar?</h1>
          <p className="text-muted-foreground">
            Busque peladas abertas como avulso ou gerencie seu próprio grupo.
          </p>

          <div className="segmented w-full">
            <Button
              type="button"
              variant="ghost"
              data-active={mode === "avulso"}
              onClick={() => setMode("avulso")}
            >
              Sou Avulso
            </Button>
            <Button
              type="button"
              variant="ghost"
              data-active={mode === "create"}
              onClick={() => setMode("create")}
            >
              Criar grupo
            </Button>
            <Button
              type="button"
              variant="ghost"
              data-active={mode === "join"}
              onClick={() => setMode("join")}
            >
              Tenho convite
            </Button>
          </div>

          {mode === "avulso" ? (
            <div className="w-full space-y-6 text-left">
              <form onSubmit={saveAvulsoProfile} className="modal-body">
                <div className="form-grid">
                  <Field label="Seu apelido em campo">
                    <input
                      required
                      minLength={2}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="Ex.: Antonio"
                    />
                  </Field>
                  <Field label="Cidade">
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Santos"
                    />
                  </Field>
                </div>
                <div className="form-grid">
                  <Field label="Posição principal">
                    <select value={position} onChange={(e) => setPosition(e.target.value)}>
                      {positions.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Nível técnico">
                    <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {"★".repeat(n)} · {n}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Field label="WhatsApp (para o organizador falar com você)">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="13999999999"
                  />
                </Field>
                <Button disabled={app.busy} type="submit" variant={avulsoSaved ? "secondary" : "default"}>
                  {avulsoSaved ? <Check /> : <UserPlus />}
                  {avulsoSaved ? "Perfil de avulso ativo (atualizar)" : "Salvar perfil de avulso"}
                </Button>
              </form>

              {avulsoSaved && (
                <div className="space-y-3 border-t pt-4">
                  <h2 className="text-lg font-bold">Peladas precisando de avulsos</h2>
                  <OpenMatchesView />
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={saveGroup} className="modal-body w-full text-left">
              <Field label={mode === "join" ? "Código de convite" : "Nome do grupo"}>
                <input
                  required
                  minLength={3}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={mode === "join" ? "Cole o código" : "Ex.: Pelada de Quinta"}
                />
              </Field>
              <Field label="Apelido">
                <input
                  required
                  minLength={2}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                />
              </Field>
              <Field label="Posição principal">
                <select value={position} onChange={(e) => setPosition(e.target.value)}>
                  {positions.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </Field>
              <Field label="Nível técnico inicial">
                <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {"★".repeat(n)} · {n}
                    </option>
                  ))}
                </select>
              </Field>
              <Button disabled={app.busy} type="submit">
                <ShieldCheck />
                {mode === "join" ? "Entrar no grupo" : "Criar grupo"}
              </Button>
            </form>
          )}
        </>
      )}
    </section>
  );
}