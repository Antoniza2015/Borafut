import { useState } from "react";
import { Shuffle, Shirt, Copy, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useFootball } from "./context";
import { drawTeams, average, type DrawMode } from "./domain";
import { GroupBar, Empty, Field, Avatar, PlayerInfo, Score, copyText } from "./shared";
import { ShareCard } from "./share-card";
import { matchDate, matchTime } from "./domain";
export function DrawPage() {
  const app = useFootball();
  const [count, setCount] = useState(2);
  const [mode, setMode] = useState<DrawMode>("balanced");
  const [sharing, setSharing] = useState(false);
  const { w, match } = app;
  const draw = w.draws.find((d) => d.match_id === match?.id);
  const teams = draw?.teams.map((ids) => w.members.filter((p) => ids.includes(p.id))) ?? [];
  const confirmed = w.members.filter((p) =>
    w.attendance.some(
      (a) => a.member_id === p.id && a.match_id === match?.id && a.status === "confirmed",
    ),
  );
  const overall = (id: string) =>
    average(w, id) ?? (w.members.find((p) => p.id === id)?.initial_level ?? 3) * 2;
  async function generate() {
    if (!match) return;
    await app.run(async () => {
      if (!app.admin) throw new Error("Somente o organizador pode sortear times.");
      if (match.status === "closed") throw new Error("Esta partida já foi encerrada.");
      const result = drawTeams(confirmed, count, mode, overall);
      const ids = result.map((t) => t.map((p) => p.id));
      if (app.demo)
        app.updateDemo((current) => ({
          ...current,
          draws: [
            ...current.draws.filter((d) => d.match_id !== match.id),
            { match_id: match.id, mode, teams: ids },
          ],
        }));
      else {
        const { error } = await supabase.rpc("save_draw", {
          p_game: match.id,
          p_mode: mode,
          p_teams: ids,
        });
        if (error) throw new Error(error.message);
      }
    });
  }
  function share() {
    copyText(
      `⚽ *${w.group.name}*\n\n${teams.map((t, i) => `${["🟡", "🔵", "⚪"][i]} *TIME ${i + 1}*\n${t.map((p) => `${p.playing_position === "Goleiro" ? "🧤" : "👕"} ${p.nickname}`).join("\n")}`).join("\n\n")}\n\n🏟️ ${match?.venue ?? ""}\nBoraFut FC`,
    );
  }
  return (
    <>
      <GroupBar />
      <div className="title-row">
        <div>
          <h1 className="page-title">BoraFut, equilibrado.</h1>
          <p className="page-description">Os times da próxima pelada.</p>
        </div>
        {!!teams.length && (
          <Button variant="outline" size="sm" onClick={() => setSharing(true)}>
            <Copy />
            Compartilhar
          </Button>
        )}
      </div>
      {app.admin && (
        <div className="draw-options">
          <Field label="Formato">
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              <option value={2}>2 times</option>
              <option value={3}>3 times</option>
            </select>
          </Field>
          <Field label="Modo de sorteio">
            <select
              value={mode}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "random" || v === "position" || v === "balanced") setMode(v);
              }}
            >
              <option value="random">Totalmente aleatório</option>
              <option value="position">Por posição</option>
              <option value="balanced">Equilibrado · posição + nível</option>
            </select>
          </Field>
          <Button disabled={app.busy || !match || match.status === "closed"} onClick={generate}>
            {teams.length ? <RefreshCw /> : <Shuffle />}
            {teams.length ? "Refazer sorteio" : "Sortear times"}
          </Button>
        </div>
      )}
      <div className="section-heading">
        <h2>
          <Shirt />
          Em campo <span className="section-count">{confirmed.length} confirmados</span>
        </h2>
        {app.admin && (
          <span className="eyebrow">
            <ShieldCheck />
            Organizador
          </span>
        )}
      </div>
      {teams.length ? (
        <div className="team-grid">
          {teams.map((team, i) => (
            <section key={i} className="team-card">
              <div className="team-heading">
                <h3>
                  <Shirt />
                  Time {i + 1}
                </h3>
                <span>
                  Overall {(team.reduce((s, p) => s + overall(p.id), 0) / team.length).toFixed(1)}
                </span>
              </div>
              <div className="pitch">
                {team.slice(0, 5).map((p) => (
                  <Shirt key={p.id} className="pitch-shirt" fill="currentColor" />
                ))}
              </div>
              <div className="team-members">
                {team.map((p) => (
                  <div className="player-row" key={p.id}>
                    <Avatar member={p} />
                    <PlayerInfo member={p} />
                    <Score value={average(w, p.id)} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Empty
          icon={<Shuffle />}
          heading={app.admin ? "Quem vai vestir cada camisa?" : "Aguardando o sorteio"}
          description={
            app.admin
              ? "Os jogadores confirmados estão prontos para o sorteio."
              : "O organizador ainda não definiu os times."
          }
        />
      )}
      {teams.length > 0 && (
        <div className="mt-6 flex justify-end">
          <Button variant="outline" onClick={share}>
            <Copy />
            Copiar times para WhatsApp
          </Button>
        </div>
      )}
      <ShareCard open={sharing} onClose={() => setSharing(false)} title="Times Sorteados" subtitle="Os times da próxima pelada em uma imagem." filename="borafut-times" text={`${w.group.name} · Times Sorteados · BoraFut FC`}>
        <h2 className="font-display text-2xl mt-3">{w.group.name}</h2>
        <div className="share-teams">{teams.map((team, i) => <div key={i}><h3>Time {i + 1}</h3><ul>{team.map((p) => <li key={p.id}>{p.playing_position === "Goleiro" ? "🧤" : "👕"} {p.nickname}</li>)}</ul></div>)}</div>
        {match && <p className="share-match-meta">{matchDate(match)} · {matchTime(match)}h<br />{match.venue}</p>}
      </ShareCard>
    </>
  );
}
