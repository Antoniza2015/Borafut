import { useState } from "react";
import { Trophy, Star, Target, CalendarCheck, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFootball } from "./context";
import { monthlyRanking, monthKey } from "./domain";
import { GroupBar, Avatar, PlayerInfo, Score, Field, Empty } from "./shared";
export function RankingPage() {
  const { w } = useFootball();
  const [month, setMonth] = useState(monthKey(w.matches[0]?.starts_at ?? new Date().toISOString()));
  const [metric, setMetric] = useState<"average" | "goals" | "attendance">("average");
  const rows = monthlyRanking(w, month, metric);
  const games = w.matches.filter(
    (m) => m.status === "closed" && monthKey(m.starts_at) === month,
  ).length;
  return (
    <>
      <GroupBar />
      <div className="title-row">
        <div>
          <h1 className="page-title">A elite do BoraFut.</h1>
          <p className="page-description">Cada jogo conta. Cada presença também.</p>
        </div>
        <Field label="Mês">
          <input
            type="month"
            aria-label="Mês do ranking"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </Field>
      </div>
      <div className="segmented">
        {[
          { id: "average" as const, label: "Média Sofascore", icon: Star },
          { id: "goals" as const, label: "Artilharia", icon: Target },
          { id: "attendance" as const, label: "Assiduidade", icon: CalendarCheck },
        ].map((t) => (
          <Button
            variant="ghost"
            key={t.id}
            data-active={metric === t.id}
            onClick={() => setMetric(t.id)}
          >
            <t.icon />
            {t.label}
          </Button>
        ))}
      </div>
      <div className="section-heading">
        <h2>
          <Trophy />
          Ranking mensal
        </h2>
        <span className="section-count">
          {games} {games === 1 ? "partida encerrada" : "partidas encerradas"}
        </span>
      </div>
      {games === 0 ? (
        <Empty
          icon={<CalendarDays />}
          heading="A disputa ainda vai começar"
          description="O ranking deste mês aparece após a primeira partida encerrada."
        />
      ) : (
        <table className="ranking-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Jogador</th>
              <th>{metric === "average" ? "Média" : metric === "goals" ? "Gols" : "Presenças"}</th>
              <th>{metric === "goals" ? "Assist." : "Jogos"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.member.id}>
                <td>
                  <span className="rank-number">{String(i + 1).padStart(2, "0")}</span>
                </td>
                <td>
                  <div className="ranking-player">
                    <Avatar member={r.member} />
                    <PlayerInfo member={r.member} />
                  </div>
                </td>
                <td>
                  {metric === "average" ? (
                    <Score value={r.mean} />
                  ) : (
                    <span className="ranking-metric">{r.value}</span>
                  )}
                </td>
                <td className="text-muted-foreground text-xs">
                  {metric === "goals" ? r.assists : r.attendance}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
