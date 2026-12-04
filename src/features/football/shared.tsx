import { useState, type ReactNode, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  Users,
  Plus,
  UserRound,
  Star,
  Copy,
  ShieldCheck,
  LogOut,
  SlidersHorizontal,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useFootball } from "./context";
import { initials, positions, ratingTone, matchDate, matchTime, type Member } from "./domain";
export function Avatar({ member }: { member: Member }) {
  return (
    <div className="player-avatar" data-position={member.playing_position}>
      {initials(member.nickname)}
    </div>
  );
}
export function Score({ value }: { value: number | null }) {
  return (
    <span className="score" data-tone={ratingTone(value)}>
      {value === null ? "—" : value.toFixed(1)}
    </span>
  );
}
export function Stars({ value }: { value: number }) {
  return (
    <span className="player-stars" aria-label={`${value} estrelas`}>
      {Array.from({ length: value }, (_, i) => (
        <Star key={i} />
      ))}
    </span>
  );
}
export function PlayerInfo({ member, me = false }: { member: Member; me?: boolean }) {
  return (
    <div className="player-info">
      <div className="player-name">
        {member.nickname}
        {me && <span className="demo-label">Você</span>}
      </div>
      <div className="player-meta">
        <span>{member.playing_position}</span>
        <span className="separator" />
        <span>{member.player_type}</span>
      </div>
    </div>
  );
}
export function Empty({
  icon,
  heading,
  description,
  children,
}: {
  icon: ReactNode;
  heading: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="content-empty">
      {icon}
      <h3>{heading}</h3>
      <p>{description}</p>
      {children}
    </div>
  );
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Texto copiado!");
  } catch {
    toast.error("Não foi possível copiar. Permita o acesso à área de transferência.");
  }
}
export function GroupBar() {
  const app = useFootball();
  const [modal, setModal] = useState<"group" | "invite" | "profile" | "demo" | "select" | null>(
    null,
  );
  const [join, setJoin] = useState(false);
  const [profileId, setProfileId] = useState(app.me?.id ?? "");
  const profile = app.w.members.find((p) => p.id === profileId) ?? app.me;
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState(app.me?.nickname ?? "");
  const [position, setPosition] = useState<string>(app.me?.playing_position ?? "Meio-Campo");
  const [type, setType] = useState<string>(app.me?.player_type ?? "Avulso");
  const [level, setLevel] = useState(app.me?.initial_level ?? 3);
  function openProfile(member = app.me) {
    setProfileId(member?.id ?? "");
    setNickname(member?.nickname ?? "");
    setPosition(member?.playing_position ?? "Meio-Campo");
    setType(member?.player_type ?? "Avulso");
    setLevel(member?.initial_level ?? 3);
    setModal("profile");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    const success = await app.run(async () => {
      if (modal === "group") {
        if (!app.user) throw new Error("Entre na sua conta para criar ou entrar em um grupo.");
        const result = join
          ? await supabase.rpc("join_group", {
              p_code: name,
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
        await app.refresh();
        toast.success(join ? "Você entrou no grupo!" : "Grupo criado!");
      } else if (profile) {
        if (app.demo) {
          if (
            position !== profile.playing_position &&
            app.w.attendance.some(
              (a) =>
                a.member_id === profile.id &&
                app.w.matches.some((m) => m.id === a.match_id && m.status === "open"),
            )
          )
            throw new Error("Saia da lista antes de mudar de posição.");
          app.updateDemo((w) => ({
            ...w,
            members: w.members.map((p) =>
              p.id === profile.id
                ? {
                    ...p,
                    nickname,
                    playing_position: positions.find((x) => x === position) ?? p.playing_position,
                    player_type: type === "Mensalista" ? "Mensalista" : "Avulso",
                    initial_level: level,
                  }
                : p,
            ),
          }));
        } else {
          const { error } = await supabase.rpc("save_member", {
            p_member: profile.id,
            p_nickname: nickname,
            p_position: position,
            p_type: type,
            p_level: level,
          });
          if (error) throw new Error(error.message);
        }
        toast.success("Perfil atualizado.");
      }
    });
    if (success) setModal(null);
  }
  return (
    <>
      <div className="page-top">
        <div>
          <div className="eyebrow">
            <Users />
            Seu grupo
          </div>
          <Button
            variant="ghost"
            className="group-label h-auto p-0 hover:bg-transparent"
            onClick={() => setModal("select")}
          >
            {app.w.group.name}
            <ChevronDown size={14} />
            {app.demo && <span className="demo-label">Exemplo</span>}
          </Button>
        </div>
        <div className="title-tools">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openProfile()}
            title="Meu perfil"
            aria-label="Meu perfil"
          >
            <UserRound />
          </Button>
          {app.demo && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setModal("demo")}
              title="Jogador e função do exemplo"
              aria-label="Jogador e função do exemplo"
            >
              <SlidersHorizontal />
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setModal("invite")}>
            <Users />
            Convidar
          </Button>
          <Button
            className="new-group-shortcut"
            variant="ghost"
            size="sm"
            onClick={() => {
              setName("");
              setModal("group");
            }}
            title="Criar ou entrar em grupo"
            aria-label="Criar ou entrar em grupo"
          >
            <Plus />
          </Button>
        </div>
      </div>
      {app.w.matches.length > 1 && (
        <div className="match-selector">
          <Field label="Partida">
            <select value={app.match?.id ?? ""} onChange={(e) => app.selectMatch(e.target.value)}>
              {app.w.matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {matchDate(m)} · {matchTime(m)} · {m.status === "closed" ? "Encerrada" : "Aberta"}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}
      <Dialog
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) setModal(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>
            {modal === "group"
              ? join
                ? "Entrar em um grupo"
                : "Criar um grupo"
              : modal === "profile"
                ? "Meu perfil"
                : modal === "invite"
                  ? "Convide a galera"
                  : modal === "demo"
                    ? "Grupo de exemplo"
                    : "Seus grupos"}
          </DialogTitle>
          <DialogDescription>
            {modal === "demo"
              ? "As alterações do exemplo duram até recarregar a página."
              : modal === "invite"
                ? "Compartilhe o convite com os jogadores."
                : "BoraFut FC"}
          </DialogDescription>
          {modal === "select" && (
            <div className="modal-body">
              {app.groups.map((g) => (
                <Button
                  variant="ghost"
                  key={g.id}
                  onClick={() => {
                    app.select(g.id);
                    setModal(null);
                  }}
                >
                  {g.name}
                </Button>
              ))}
              <Button
                variant="outline"
                onClick={() => {
                  setName("");
                  setModal("group");
                }}
              >
                <Plus />
                Criar ou entrar em um grupo
              </Button>
            </div>
          )}
          {modal === "invite" && (
            <div className="modal-body">
              {app.demo ? (
                <p className="text-muted-foreground text-sm">
                  Este é um grupo fictício. Crie seu grupo para gerar um convite válido.
                </p>
              ) : (
                <>
                  <Field label="Código de convite">
                    <input readOnly value={app.w.group.invite_code} />
                  </Field>
                  <Button
                    onClick={() =>
                      copyText(`${window.location.origin}/convite?code=${app.w.group.invite_code}`)
                    }
                  >
                    <Copy />
                    Copiar link de convite
                  </Button>
                  <Button variant="outline" asChild>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`⚽ Entre na ${app.w.group.name} no BoraFut FC! ${typeof window === "undefined" ? "" : window.location.origin}/convite?code=${app.w.group.invite_code}`)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle />
                      Enviar pelo WhatsApp
                    </a>
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  setModal("group");
                  setJoin(false);
                }}
              >
                Criar meu grupo
              </Button>
            </div>
          )}
          {modal === "demo" && (
            <div className="modal-body">
              <Field label="Jogador">
                <select value={app.me?.id ?? ""} onChange={(e) => app.demoPlayer(e.target.value)}>
                  {app.w.members.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.nickname} · {p.player_type}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Função no exemplo">
                <select
                  value={app.admin ? "admin" : "player"}
                  onChange={(e) => app.demoAdmin(e.target.value === "admin")}
                >
                  <option value="admin">Organizador</option>
                  <option value="player">Jogador</option>
                </select>
              </Field>
              <Button onClick={() => setModal(null)}>
                <Check />
                Continuar
              </Button>
            </div>
          )}
          {(modal === "group" || modal === "profile") &&
            (!app.user && modal === "group" ? (
              <div className="modal-body">
                <p className="text-muted-foreground text-sm">
                  Entre para guardar seu grupo e convidar os jogadores.
                </p>
                <Button asChild>
                  <Link to="/auth" onClick={() => setModal(null)}>
                    Entrar ou cadastrar
                  </Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={save} className="modal-body">
                {modal === "group" && (
                  <>
                    <div className="segmented">
                      <Button
                        type="button"
                        variant="ghost"
                        data-active={!join}
                        onClick={() => setJoin(false)}
                      >
                        Criar grupo
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        data-active={join}
                        onClick={() => setJoin(true)}
                      >
                        Tenho um convite
                      </Button>
                    </div>
                    <Field label={join ? "Código de convite" : "Nome do grupo"}>
                      <input
                        required
                        minLength={3}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={join ? "Cole o código" : "Ex.: Pelada de Quinta"}
                      />
                    </Field>
                  </>
                )}
                {modal === "profile" && app.admin && (
                  <Field label="Jogador do grupo">
                    <select
                      value={profile?.id ?? ""}
                      onChange={(e) =>
                        openProfile(app.w.members.find((p) => p.id === e.target.value))
                      }
                    >
                      {app.w.members.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nickname}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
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
                {modal === "profile" && (
                  <Field label="Tipo de jogador">
                    <select
                      disabled={!app.admin}
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                    >
                      <option>Mensalista</option>
                      <option>Avulso</option>
                    </select>
                  </Field>
                )}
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
                  {modal === "profile" ? "Salvar perfil" : join ? "Entrar no grupo" : "Criar grupo"}
                </Button>
              </form>
            ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
