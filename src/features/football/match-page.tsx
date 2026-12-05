import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Plus,
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Check,
  Search,
  ShieldCheck,
  ArrowUpRight,
  MessageCircle,
  Settings2,
  Flag,
  LockKeyhole,
  ChevronRight,
  Shuffle,
  UserPlus,
  Globe,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import pitchAsset from "@/assets/society-pitch.png.asset.json";
import { BrandLogo } from "./brand-logo";
import { useFootball } from "./context";
import { GroupBar, Avatar, PlayerInfo, Stars, Field, Empty } from "./shared";
import { generalOpen, matchDate, matchTime, positions, type Match } from "./domain";
import { OpenMatchesView } from "./open-matches-view";

function localInput(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function MatchPage() {
  const app = useFootball();
  const { w, match, me, admin, busy } = app;
  const [tab, setTab] = useState("confirmed");
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [edit, setEdit] = useState<Match | "new" | null>(null);
  const [close, setClose] = useState(false);
  const [guestModal, setGuestModal] = useState(false);
  const [openVitrine, setOpenVitrine] = useState(false);

  const list = match ? w.attendance.filter((a) => a.match_id === match.id) : [];
  const confirmed = list.filter((a) => a.status === "confirmed");
  const waiting = list.filter((a) => a.status === "waiting");
  const out = w.members.filter((p) => !list.some((a) => a.member_id === p.id));
  const selected =
    tab === "out"
      ? out
      : w.members.filter((p) =>
          (tab === "confirmed" ? confirmed : waiting).some((a) => a.member_id === p.id),
        );
  const shown = selected
    .filter((p) => p.nickname.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (a.id === me?.id ? -1 : b.id === me?.id ? 1 : 0));
  const mine = list.find((a) => a.member_id === me?.id);
  const line = confirmed.filter(
    (a) => w.members.find((p) => p.id === a.member_id)?.playing_position !== "Goleiro",
  ).length;
  const keepers = confirmed.length - line;
  const open = match ? generalOpen(match) : false;

  return (
    <>
      <GroupBar />
      <div className="title-row">
        <div>
          <h1 className="page-title">Bora pra próxima?</h1>
          <p className="page-description">O BoraFut começa antes de entrar em campo.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!app.demo && (
            <Button variant="outline" size="sm" onClick={() => setOpenVitrine(true)}>
              <Globe />
              Peladas abertas
            </Button>
          )}
          {admin && (
            <Button variant="outline" size="sm" onClick={() => setEdit("new")}>
              <Plus />
              Nova partida
            </Button>
          )}
        </div>
      </div>
      {!match ? (
        <Empty
          icon={<CalendarDays />}
          heading="A próxima pelada começa aqui"
          description="Seu grupo ainda não tem partidas."
        >
          {admin && (
            <Button onClick={() => setEdit("new")}>
              <Plus />
              Criar partida
            </Button>
          )}
        </Empty>
      ) : (
        <div className="match-layout">
          <div className="match-left">
            <section className="match-photo">
              <img
                src={pitchAsset.url}
                alt="Quadra society iluminada com gramado verde e bola de futebol"
              />
              <div className="match-cover-text">
                <div>
                  <span className="cover-tag">
                    <span className="status-dot" />
                    {match.status === "closed"
                      ? "Partida encerrada"
                      : match.public_avulsos
                        ? "Aberta para avulsos"
                        : "Próxima partida"}
                  </span>
                  <h2>
                    Pelada de{" "}
                    {new Intl.DateTimeFormat("pt-BR", {
                      weekday: "long",
                      timeZone: "America/Fortaleza",
                    })
                      .format(new Date(match.starts_at))
                      .replace("-feira", "")}
                  </h2>
                  <div className="text-muted-foreground text-xs">
                    {w.group.name} <span className="mx-2">/</span> Society
                  </div>
                </div>
                <div className="cover-details">
                  <span>
                    <CalendarDays />
                    {matchDate(match)}
                  </span>
                  <span>
                    <Clock />
                    {matchTime(match)}h
                  </span>
                  <span>
                    <MapPin />
                    {match.venue}
                  </span>
                </div>
              </div>
              <BrandLogo className="match-crest" decorative />
            </section>
            <div className="section-heading">
              <h2>
                <Users />
                Lista de jogadores <span className="section-count">{w.members.length}</span>
              </h2>
              <div className="flex items-center gap-1">
                {admin && match.status === "open" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setGuestModal(true)}
                  >
                    <UserPlus />
                    Convidado
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  title="Buscar jogador"
                  aria-label="Buscar jogador"
                  onClick={() => setShowSearch(!showSearch)}
                >
                  <Search />
                </Button>
              </div>
            </div>
            {showSearch && (
              <Field label="Buscar jogador">
                <input
                  autoFocus
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Nome do jogador"
                />
              </Field>
            )}
            <div className="segmented" role="tablist" aria-label="Status de presença">
              {[
                { id: "confirmed", label: "Confirmados", count: confirmed.length },
                { id: "waiting", label: "Lista de espera", count: waiting.length },
                { id: "out", label: "Fora", count: out.length },
              ].map((t) => (
                <Button
                  key={t.id}
                  variant="ghost"
                  role="tab"
                  aria-selected={tab === t.id}
                  data-active={tab === t.id}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                  <span className="section-count">{t.count}</span>
                </Button>
              ))}
            </div>
            <div className="player-list">
              {shown.length ? (
                shown.map((p) => {
                  const entry = list.find((a) => a.member_id === p.id);
                  return (
                    <div className="player-row" key={p.id}>
                      <Avatar member={p} />
                      <PlayerInfo member={p} me={p.id === me?.id} />
                      <Stars value={p.initial_level} />
                      <span
                        className={`presence-badge ${entry?.status === "waiting" ? "waiting" : !entry ? "out" : ""}`}
                      >
                        {entry?.status === "confirmed" ? (
                          <Check />
                        ) : entry?.status === "waiting" ? (
                          <Clock />
                        ) : null}
                        {entry?.status === "confirmed"
                          ? entry.entry_type === "Mensalista"
                            ? "Pré-lista"
                            : "Avulso"
                          : entry?.status === "waiting"
                            ? `${waiting.findIndex((a) => a.member_id === p.id) + 1}º na fila`
                            : "Fora"}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-muted-foreground text-xs py-8 text-center">
                  {tab === "waiting"
                    ? "Nenhum jogador na fila de espera."
                    : tab === "out"
                      ? "Todo mundo está na lista!"
                      : "Nenhum jogador encontrado."}
                </p>
              )}
            </div>
          </div>
          <aside className="match-right">
            <section className="side-panel">
              <div className="panel-top">
                <h3>Sua vaga em campo</h3>
                <span className="phase-label">
                  {match.status === "closed"
                    ? "ENCERRADA"
                    : open
                      ? "FASE 2 · GERAL"
                      : "FASE 1 · PRÉ-LISTA"}
                </span>
              </div>
              <div className="deadline">
                <Clock />
                {match.status === "closed"
                  ? "O jogo terminou. Hora das notas!"
                  : open
                    ? "Lista aberta para todos os jogadores"
                    : `Prioridade até ${new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Fortaleza" }).format(new Date(match.priority_until))}`}
              </div>
              <Capacity label="Jogadores de linha" value={line} max={match.line_limit} />
              <Capacity label="Goleiros" value={keepers} max={match.keeper_limit} goalkeeper />
              <div className="panel-divider" />
              {me && (
                <div className="your-status">
                  <Avatar member={me} />
                  <div>
                    <strong>{me.nickname}</strong>
                    <p>
                      {me.player_type} ·{" "}
                      {mine?.status === "confirmed"
                        ? "Presença confirmada"
                        : mine?.status === "waiting"
                          ? "Na lista de espera"
                          : "Ainda não confirmado"}
                    </p>
                  </div>
                </div>
              )}
              {match.status === "closed" ? (
                <Button className="w-full" asChild>
                  <Link to="/avaliacoes">
                    <StarIcon />
                    Avaliar a partida
                  </Link>
                </Button>
              ) : (
                <>
                  <Button
                    className="w-full h-10"
                    variant={mine ? "secondary" : "default"}
                    disabled={busy || (!mine && me?.player_type === "Avulso" && !open)}
                    onClick={() => app.confirm(!mine)}
                  >
                    {mine?.status === "confirmed" ? (
                      <Check />
                    ) : mine?.status === "waiting" ? (
                      <Clock />
                    ) : (
                      <ChevronRight />
                    )}
                    {mine?.status === "confirmed"
                      ? "Presença confirmada"
                      : mine?.status === "waiting"
                        ? "Na lista de espera"
                        : "Confirmar presença"}
                  </Button>
                  {mine && (
                    <Button
                      variant="link"
                      className="w-full text-muted-foreground text-[10px] h-7"
                      onClick={() => app.confirm(false)}
                      disabled={busy}
                    >
                      Não vou jogar · sair da lista
                    </Button>
                  )}
                  <p className="panel-note">
                    {!open
                      ? "Mensalistas têm prioridade nesta fase."
                      : "As vagas são preenchidas por ordem de confirmação."}
                    <br />
                    {me?.player_type === "Avulso" && !open
                      ? "Aguarde a abertura da lista geral."
                      : `${match.line_limit + match.keeper_limit - confirmed.length} vagas disponíveis para a pelada.`}
                  </p>
                </>
              )}
            </section>
            <section className="side-panel">
              <div className="panel-top">
                <h3>O palco da pelada</h3>
                <MapPin />
              </div>
              <div className="location-line">
                <MapPin />
                <div>
                  <strong>{match.venue}</strong>
                  <p>{match.address}</p>
                </div>
              </div>
              <div className="location-actions">
                <Button variant="outline" size="sm" asChild>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(match.venue + " " + match.address)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver no mapa <ArrowUpRight />
                  </a>
                </Button>
                {match.venue_phone && (
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={`https://wa.me/${match.venue_phone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle />
                      WhatsApp
                    </a>
                  </Button>
                )}
              </div>
            </section>
            {admin && (
              <section className="side-panel">
                <div className="panel-top">
                  <span className="small-label">Área do organizador</span>
                  <ShieldCheck />
                </div>
                <div className="admin-actions">
                  {match.status === "open" && (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => setGuestModal(true)}>
                        <UserPlus />
                        Adicionar convidado de fora <ArrowUpRight className="ml-auto" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEdit(match)}>
                        <Settings2 />
                        Editar partida e vagas avulsas <ArrowUpRight className="ml-auto" />
                      </Button>
                      {!open && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => app.action("release")}
                          disabled={busy}
                        >
                          <LockKeyhole />
                          Liberar lista geral <ArrowUpRight className="ml-auto" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" asChild>
                        <Link to="/sorteio">
                          <Shuffle />
                          Sortear times <ArrowUpRight className="ml-auto" />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setClose(true)}>
                        <Flag />
                        Encerrar partida <ArrowUpRight className="ml-auto" />
                      </Button>
                    </>
                  )}
                  {match.status === "closed" && (
                    <Button variant="ghost" size="sm" asChild>
                      <Link to="/avaliacoes">
                        <Flag />
                        Lançar gols e assistências <ArrowUpRight className="ml-auto" />
                      </Link>
                    </Button>
                  )}
                </div>
              </section>
            )}
          </aside>
        </div>
      )}

      {match && (
        <AddGuestDialog
          open={guestModal}
          matchId={match.id}
          onClose={() => setGuestModal(false)}
        />
      )}

      <Dialog open={openVitrine} onOpenChange={setOpenVitrine}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>Peladas abertas para avulsos</DialogTitle>
          <DialogDescription>
            Entre em peladas da sua cidade que estão precisando fechar time.
          </DialogDescription>
          <OpenMatchesView />
        </DialogContent>
      </Dialog>

      <MatchEditor
        key={edit === null ? "none" : edit === "new" ? "new" : edit.id}
        edit={edit}
        onClose={() => setEdit(null)}
      />
      <Dialog open={close} onOpenChange={setClose}>
        <DialogContent>
          <DialogTitle>Encerrar a partida?</DialogTitle>
          <DialogDescription>
            A lista será fechada e somente os participantes confirmados poderão avaliar. Não será
            possível reabrir.
          </DialogDescription>
          <Button
            disabled={busy}
            onClick={async () => {
              await app.action("close");
              setClose(false);
            }}
          >
            <Flag />
            Encerrar e liberar avaliações
          </Button>
          <Button variant="outline" onClick={() => setClose(false)}>
            Cancelar
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function AddGuestDialog({
  open,
  matchId,
  onClose,
}: {
  open: boolean;
  matchId: string;
  onClose: () => void;
}) {
  const app = useFootball();
  const [nickname, setNickname] = useState("");
  const [position, setPosition] = useState<string>("Meio-Campo");
  const [level, setLevel] = useState(3);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    const ok = await app.run(async () => {
      if (app.demo) {
        const id = crypto.randomUUID();
        app.updateDemo((w) => ({
          ...w,
          members: [
            ...w.members,
            {
              id,
              group_id: w.group.id,
              user_id: null,
              nickname: `${nickname.trim()} (Conv.)`,
              playing_position: position as (typeof positions)[number],
              player_type: "Avulso",
              initial_level: level,
            },
          ],
          attendance: [
            ...w.attendance,
            {
              match_id: matchId,
              member_id: id,
              joined_at: new Date().toISOString(),
              entry_type: "Avulso",
              status: "confirmed",
            },
          ],
        }));
      } else {
        const { error } = await supabase.rpc("add_guest_to_match" as never, {
          p_game: matchId,
          p_nickname: nickname.trim(),
          p_position: position,
          p_level: level,
        } as never);
        if (error) throw new Error(error.message);
      }
      toast.success(`${nickname.trim()} adicionado à partida!`);
    });
    if (ok) {
      setNickname("");
      onClose();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogTitle>Adicionar convidado de fora</DialogTitle>
        <DialogDescription>
          Coloque alguém sem cadastro direto na lista da partida e no sorteio dos times.
        </DialogDescription>
        <form className="modal-body" onSubmit={handleAdd}>
          <Field label="Nome / Apelido do convidado">
            <input
              required
              minLength={2}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Ex.: João (Amigo do Carlos)"
            />
          </Field>
          <div className="form-grid">
            <Field label="Posição">
              <select value={position} onChange={(e) => setPosition(e.target.value)}>
                {positions.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
            <Field label="Nível (para equilibrar o sorteio)">
              <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {"★".repeat(n)} · {n}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Button type="submit" disabled={app.busy}>
            <UserPlus />
            Confirmar convidado na lista
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StarIcon() {
  return <Check />;
}

function Capacity({
  label,
  value,
  max,
  goalkeeper = false,
}: {
  label: string;
  value: number;
  max: number;
  goalkeeper?: boolean;
}) {
  return (
    <div className="capacity">
      <div className="capacity-label">
        <span>{label}</span>
        <strong>
          {value}
          <span className="text-muted-foreground"> / {max}</span>
        </strong>
      </div>
      <div className={`capacity-track${goalkeeper ? " goalkeeper" : ""}`}>
        {Array.from({ length: max }, (_, i) => (
          <i key={i} className={i >= value ? "empty" : ""} />
        ))}
      </div>
    </div>
  );
}

function MatchEditor({ edit, onClose }: { edit: Match | "new" | null; onClose: () => void }) {
  const app = useFootball();
  const existing = edit && edit !== "new" ? edit : null;
  const tomorrow = new Date(Date.now() + 48 * 3600000).toISOString();
  const [starts, setStarts] = useState(localInput(existing?.starts_at ?? tomorrow));
  const [priority, setPriority] = useState(
    localInput(existing?.priority_until ?? new Date(Date.now() + 24 * 3600000).toISOString()),
  );
  const [venue, setVenue] = useState(existing?.venue ?? "");
  const [address, setAddress] = useState(existing?.address ?? "");
  const [phone, setPhone] = useState(existing?.venue_phone ?? "");
  const [line, setLine] = useState(existing?.line_limit ?? 14);
  const [keepers, setKeepers] = useState(existing?.keeper_limit ?? 2);
  const [publicAvulsos, setPublicAvulsos] = useState(existing?.public_avulsos ?? false);
  const [avulsoFee, setAvulsoFee] = useState(existing?.avulso_fee ?? 25);
  const [city, setCity] = useState(existing?.city ?? "Santos");

  async function save(e: FormEvent) {
    e.preventDefault();
    const success = await app.run(async () => {
      if (new Date(priority) >= new Date(starts))
        throw new Error("O prazo da pré-lista deve ser anterior à partida.");
      if (app.demo) {
        const m: Match = {
          id: existing?.id ?? crypto.randomUUID(),
          group_id: app.w.group.id,
          starts_at: new Date(starts).toISOString(),
          priority_until: new Date(priority).toISOString(),
          venue,
          address,
          venue_phone: phone,
          line_limit: line,
          keeper_limit: keepers,
          general_open: existing?.general_open ?? publicAvulsos,
          status: "open",
          public_avulsos: publicAvulsos,
          avulso_fee: avulsoFee,
          city,
        };
        app.updateDemo((w) => ({
          ...w,
          matches: existing ? w.matches.map((x) => (x.id === m.id ? m : x)) : [m, ...w.matches],
        }));
      } else {
        const args = {
          p_group: app.w.group.id,
          p_starts: new Date(starts).toISOString(),
          p_priority: new Date(priority).toISOString(),
          p_venue: venue,
          p_address: address,
          p_phone: phone,
          p_line: line,
          p_keepers: keepers,
        };
        const result = existing
          ? await supabase.rpc("save_match", { ...args, p_match: existing.id })
          : await supabase.rpc("create_match", args);
        if (result.error) throw new Error(result.error.message);

        const matchId = existing?.id ?? (result.data as unknown as string);
        if (matchId) {
          const pubRes = await supabase.rpc("set_match_public_avulsos" as never, {
            p_game: matchId,
            p_public: publicAvulsos,
            p_fee: Number(avulsoFee) || 0,
            p_city: city.trim() || "Santos",
          } as never);
          if (pubRes.error) throw new Error(pubRes.error.message);
        }
      }
    });
    if (success) onClose();
  }

  return (
    <Dialog
      open={edit !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>{existing ? "Editar partida" : "Nova partida"}</DialogTitle>
        <DialogDescription>Defina o horário, a quadra e as vagas da pelada.</DialogDescription>
        <form className="modal-body" onSubmit={save}>
          <Field label="Data e horário">
            <input
              type="datetime-local"
              required
              value={starts}
              onChange={(e) => setStarts(e.target.value)}
            />
          </Field>
          <Field label="Prazo de prioridade dos mensalistas">
            <input
              type="datetime-local"
              required
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            />
          </Field>
          <Field label="Nome da quadra">
            <input required value={venue} onChange={(e) => setVenue(e.target.value)} />
          </Field>
          <div className="form-grid">
            <Field label="Endereço">
              <input required value={address} onChange={(e) => setAddress(e.target.value)} />
            </Field>
            <Field label="Cidade">
              <input required value={city} onChange={(e) => setCity(e.target.value)} />
            </Field>
          </div>
          <Field label="WhatsApp da quadra (com país e DDD)">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="5513999991234"
            />
          </Field>
          <div className="form-grid">
            <Field label="Vagas na linha">
              <input
                required
                type="number"
                min={1}
                max={100}
                value={line}
                onChange={(e) => setLine(Number(e.target.value))}
              />
            </Field>
            <Field label="Vagas para goleiros">
              <input
                required
                type="number"
                min={1}
                max={20}
                value={keepers}
                onChange={(e) => setKeepers(Number(e.target.value))}
              />
            </Field>
          </div>

          <div className="border-border space-y-3 rounded-lg border p-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={publicAvulsos}
                onChange={(e) => setPublicAvulsos(e.target.checked)}
              />
              Abrir vagas na vitrine pública para jogadores avulsos
            </label>
            {publicAvulsos && (
              <Field label="Valor da diária para avulso (R$)">
                <input
                  type="number"
                  min={0}
                  step="0.50"
                  value={avulsoFee}
                  onChange={(e) => setAvulsoFee(Number(e.target.value))}
                />
              </Field>
            )}
          </div>

          <Button type="submit" disabled={app.busy}>
            <Check />
            Salvar partida
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}