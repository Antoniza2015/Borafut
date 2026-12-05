import { useState } from "react";
import { Trophy, Fish, Flag, Save, LockKeyhole, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useFootball } from "./context";
import { average, initials, matchDate, type Member } from "./domain";
import { GroupBar, Avatar, PlayerInfo, Score, Empty, Field } from "./shared";
import { ShareCard, type FifaCardData } from "./share-card";

const positionShortMap: Record<Member["playing_position"], string> = {
  Goleiro: "GOL",
  Defensor: "ZAG",
  "Meio-Campo": "MEI",
  Atacante: "ATA",
};

export function RatingsPage() {
  const app = useFootball();
  const { w, match, me } = app;
  const [tab, setTab] = useState("ratings");
  const [editing, setEditing] = useState<Member | null>(null);
  const [cardMode, setCardMode] = useState<"mvp" | "bagre" | null>(null);

  const confirmed = w.members.filter((p) =>
    w.attendance.some(
      (a) => a.match_id === match?.id && a.member_id === p.id && a.status === "confirmed",
    ),
  );
  const participated = confirmed.some((p) => p.id === me?.id);
  const ranked = confirmed
    .map((p) => ({ p, mean: average(w, p.id, match?.id) }))
    .filter((x): x is { p: Member; mean: number } => x.mean !== null)
    .sort((a, b) => b.mean - a.mean);

  const mvp = ranked[0];
  const bagre = ranked.length > 1 ? ranked[ranked.length - 1] : undefined;

  function buildFifaData(entry: { p: Member; mean: number }, variant: "mvp" | "bagre"): FifaCardData {
    const st = w.stats.find((s) => s.member_id === entry.p.id && s.match_id === match?.id);
    const goals = st?.goals ?? 0;
    const assists = st?.assists ?? 0;
    const ovr = Math.min(99, Math.max(45, Math.round(entry.mean * 10)));
    const base = variant === "mvp" ? Math.max(78, ovr - 4) : Math.min(62, ovr);

    return {
      variant,
      rating: ovr,
      positionShort: positionShortMap[entry.p.playing_position],
      nickname: entry.p.nickname,
      groupName: w.group.name,
      matchDate: match ? matchDate(match) : "",
      initials: initials(entry.p.nickname),
      stats: {
        nota: entry.mean.toFixed(1),
        gols: goals,
        assist: assists,
        ritmo: Math.min(99, base + (entry.p.playing_position === "Atacante" ? 4 : 1)),
        chute: Math.min(99, base + goals * 3),
        passe: Math.min(99, base + assists * 3),
      },
    };
  }

  const activeEntry = cardMode === "mvp" ? mvp : cardMode === "bagre" ? bagre : undefined;
  const activeFifa = activeEntry && cardMode ? buildFifaData(activeEntry, cardMode) : undefined;

  return (
    <>
      <GroupBar />
      <div className="title-row">
        <div>
          <h1 className="page-title">Quem jogou muito?</h1>
          <p className="page-description">O reconhecimento vem de quem esteve em campo.</p>
        </div>
      </div>
      {!match || match.status !== "closed" ? (
        <Empty
          icon={<LockKeyhole />}
          heading="O apito final libera as notas"
          description="As avaliações ficam disponíveis quando o organizador encerra a partida."
        >
          {app.admin && match && (
            <Button onClick={() => app.action("close")} disabled={app.busy}>
              <Flag />
              Encerrar partida
            </Button>
          )}
        </Empty>
      ) : (
        <>
          {(mvp || bagre) && (
            <div className="grid gap-3 my-5 sm:grid-cols-2">
              {mvp && (
                <div className="mvp-band !my-0 rounded-lg border border-primary/40 bg-card px-4">
                  <Trophy />
                  <div className="flex-1 min-w-0">
                    <span className="eyebrow">Craque da partida (MVP)</span>
                    <h3 className="truncate">{mvp.p.nickname}</h3>
                  </div>
                  <Score value={mvp.mean} />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCardMode("mvp")}
                    title="Gerar card FIFA do MVP"
                    aria-label="Gerar card FIFA do MVP"
                  >
                    <Share2 />
                  </Button>
                </div>
              )}

              {bagre && (
                <div className="mvp-band !my-0 rounded-lg border border-amber-800/60 bg-card px-4">
                  <Fish className="!text-amber-600" />
                  <div className="flex-1 min-w-0">
                    <span className="eyebrow">Bagre da partida</span>
                    <h3 className="truncate">{bagre.p.nickname}</h3>
                  </div>
                  <Score value={bagre.mean} />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCardMode("bagre")}
                    title="Gerar card FIFA do Bagre"
                    aria-label="Gerar card FIFA do Bagre"
                  >
                    <Share2 />
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="segmented">
            <Button
              variant="ghost"
              data-active={tab === "ratings"}
              onClick={() => setTab("ratings")}
            >
              Notas da partida
            </Button>
            {app.admin && (
              <Button variant="ghost" data-active={tab === "stats"} onClick={() => setTab("stats")}>
                Gols e assistências
              </Button>
            )}
          </div>
          {!participated && tab === "ratings" && (
            <p className="page-description mt-4">
              Você não participou desta partida e pode apenas consultar as notas.
            </p>
          )}
          <div className="rating-list">
            {confirmed.map((p) => (
              <RatingRow
                key={p.id}
                player={p}
                statistics={tab === "stats"}
                onStats={() => setEditing(p)}
              />
            ))}
          </div>
          {!w.ratings.some((r) => r.match_id === match.id) && (
            <p className="panel-note">
              Ainda não há notas. O craque e o bagre aparecem após as avaliações.
            </p>
          )}
        </>
      )}

      <StatsEditor key={editing?.id ?? "none"} player={editing} onClose={() => setEditing(null)} />

      {activeFifa && (
        <ShareCard
          open={cardMode !== null}
          onClose={() => setCardMode(null)}
          title={cardMode === "mvp" ? "Carta MVP · Craque da Pelada" : "Carta Bagre · Bola Murcha"}
          subtitle={
            cardMode === "mvp"
              ? "Compartilhe a carta ouro do craque no grupo!"
              : "A resenha não perdoa: mande a carta bronze no grupo!"
          }
          filename={cardMode === "mvp" ? "borafut-mvp-card" : "borafut-bagre-card"}
          text={`${activeEntry?.p.nickname ?? ""} · ${cardMode === "mvp" ? "MVP da Partida" : "Bagre da Partida"} · BoraFut FC`}
          fifa={activeFifa}
        />
      )}
    </>
  );
}

function RatingRow({
  player,
  statistics,
  onStats,
}: {
  player: Member;
  statistics: boolean;
  onStats: () => void;
}) {
  const app = useFootball();
  const { w, match, me } = app;
  const current = w.ratings.find(
    (r) => r.match_id === match?.id && r.rater_id === me?.id && r.target_id === player.id,
  )?.score;
  const [score, setScore] = useState(current ?? 7);
  const canRate =
    player.id !== me?.id &&
    w.attendance.some(
      (a) => a.member_id === me?.id && a.match_id === match?.id && a.status === "confirmed",
    );
  const stats = w.stats.find((s) => s.member_id === player.id && s.match_id === match?.id);
  return (
    <div className="rating-row">
      <Avatar member={player} />
      <PlayerInfo member={player} me={player.id === me?.id} />
      {statistics ? (
        <>
          <span className="text-muted-foreground text-xs">
            {stats?.goals ?? 0} G · {stats?.assists ?? 0} A
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={onStats}
            title={`Lançar estatísticas de ${player.nickname}`}
            aria-label={`Lançar estatísticas de ${player.nickname}`}
          >
            <Save />
          </Button>
        </>
      ) : (
        <>
          <Score value={average(w, player.id, match?.id)} />
          {canRate && (
            <>
              <select
                className="rounded-md border border-input bg-background h-9 px-2 text-xs"
                aria-label={`Nota de ${player.nickname}`}
                value={score}
                onChange={(e) => setScore(Number(e.target.value))}
              >
                {Array.from({ length: 15 }, (_, i) => 3 + i * 0.5).map((n) => (
                  <option key={n} value={n}>
                    {n.toFixed(1)}
                  </option>
                ))}
              </select>
              <Button
                variant={current !== undefined ? "secondary" : "outline"}
                size="icon"
                disabled={app.busy}
                onClick={() => app.rate(player.id, score)}
                title={`Salvar nota de ${player.nickname}`}
                aria-label={`Salvar nota de ${player.nickname}`}
              >
                <Save />
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );
}

function StatsEditor({ player, onClose }: { player: Member | null; onClose: () => void }) {
  const app = useFootball();
  const stats = app.w.stats.find((s) => s.member_id === player?.id && s.match_id === app.match?.id);
  const [goals, setGoals] = useState(stats?.goals ?? 0);
  const [assists, setAssists] = useState(stats?.assists ?? 0);
  return (
    <Dialog
      open={player !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogTitle>{player?.nickname} · Estatísticas</DialogTitle>
        <DialogDescription>Gols e assistências desta partida.</DialogDescription>
        <form
          className="modal-body"
          onSubmit={async (e) => {
            e.preventDefault();
            if (player) {
              await app.stats(player.id, goals, assists);
              onClose();
            }
          }}
        >
          <div className="form-grid">
            <Field label="Gols">
              <input
                type="number"
                min={0}
                max={100}
                required
                value={goals}
                onChange={(e) => setGoals(Number(e.target.value))}
              />
            </Field>
            <Field label="Assistências">
              <input
                type="number"
                min={0}
                max={100}
                required
                value={assists}
                onChange={(e) => setAssists(Number(e.target.value))}
              />
            </Field>
          </div>
          <Button type="submit" disabled={app.busy}>
            <Save />
            Salvar estatísticas
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}