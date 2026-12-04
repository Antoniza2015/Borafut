import { useState } from "react";
import { Search, MapPin, Swords, ArrowUpRight, CalendarDays, Trophy, Inbox, Send, History, FlaskConical, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Empty } from "@/features/football/shared";
import { ShareCard } from "@/features/football/share-card";
import { useChallenges } from "./context";
import { challengeDate, challengeHistory, statusLabels, type Challenge, type ChallengeGroup, type ChallengeStatus } from "./domain";
import { ChallengeCard, GroupCrest } from "./challenge-card";
import { CreateChallengeDialog, ScoreDialog, ValidateDialog } from "./dialogs";
export function ChallengesPage() {
  const app = useChallenges();
  const [tab, setTab] = useState<"discover" | "received" | "sent" | "history">("discover");
  const [city, setCity] = useState("Santos/SP");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ChallengeStatus | "all">("all");
  const [target, setTarget] = useState<ChallengeGroup | null>(null);
  const [score, setScore] = useState<Challenge | null>(null);
  const [share, setShare] = useState<Challenge | null>(null);
  const [validate, setValidate] = useState<Challenge | null>(null);
  const own = app.groups.find((g) => g.id === app.actor.groupId);
  const mine = app.items.filter((c) => [c.homeId, c.awayId].includes(app.actor.groupId));
  const history = challengeHistory(app.actor.groupId, app.items);
  const received = mine.filter((c) => c.awayId === app.actor.groupId && c.status !== "finished");
  const sent = mine.filter((c) => c.homeId === app.actor.groupId && c.status !== "finished");
  const finished = mine.filter((c) => c.status === "finished");
  const listed = (tab === "received" ? received : tab === "sent" ? sent : finished).filter((c) => status === "all" || c.status === status);
  const groups = app.groups.filter((g) => g.id !== app.actor.groupId && (city === "all" || g.city === city) && g.name.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")));
  const sharedHome = app.groups.find((g) => g.id === share?.homeId);
  const sharedAway = app.groups.find((g) => g.id === share?.awayId);
  const tabs = [
    { id: "discover" as const, label: "Encontrar grupos", icon: Search, count: null },
    { id: "received" as const, label: "Recebidos", icon: Inbox, count: received.filter((c) => c.status === "pending").length },
    { id: "sent" as const, label: "Enviados", icon: Send, count: sent.length },
    { id: "history" as const, label: "Histórico", icon: History, count: finished.length },
  ];
  return <>
    <div className="challenge-prototype"><FlaskConical /><span>Desafios · Exemplo local</span><span className="text-muted-foreground">Convites e resultados não são enviados a grupos reais.</span></div>
    <div className="challenge-group-bar">
      <div><span className="eyebrow"><ShieldCheck />{app.actor.admin ? "Organizador" : "Jogador"}</span><strong>{own?.name}</strong></div>
      {app.prototype && <div className="challenge-example-controls"><Field label="Grupo do exemplo"><select value={app.actor.groupId} onChange={(e) => app.setExampleActor({ ...app.actor, groupId: e.target.value })}>{app.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field><Field label="Função no exemplo"><select value={app.actor.admin ? "admin" : "player"} onChange={(e) => app.setExampleActor({ ...app.actor, admin: e.target.value === "admin" })}><option value="admin">Organizador</option><option value="player">Jogador</option></select></Field></div>}
    </div>
    <div className="title-row"><div><span className="eyebrow text-primary">Rachão / Contra</span><h1 className="page-title mt-2">Desafios (Contra)</h1><p className="page-description">A mesma paixão. Do outro lado do campo.</p></div><Swords className="challenge-title-icon" /></div>
    <div className="challenge-summary"><div><strong>{mine.filter((c) => c.status === "accepted").length}</strong><span>Confrontos aceitos</span></div><div><strong>{received.filter((c) => c.status === "pending").length}</strong><span>Convites recebidos</span></div><div><strong>{history.wins}<small>V</small> · {history.losses}<small>D</small> · {history.draws}<small>E</small></strong><span>Histórico oficial do exemplo</span></div></div>
    <div className="challenge-tabs" role="tablist" aria-label="Desafios"><div>{tabs.map((t) => <Button key={t.id} role="tab" aria-selected={tab === t.id} variant="ghost" data-active={tab === t.id} onClick={() => { setTab(t.id); setStatus("all"); }}><t.icon />{t.label}{t.count !== null && <span>{t.count}</span>}</Button>)}</div></div>
    {tab === "discover" ? <>
      <div className="challenge-filters"><Field label="Buscar grupo"><div className="challenge-search"><Search /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nome do grupo" /></div></Field><Field label="Cidade / região"><select value={city} onChange={(e) => setCity(e.target.value)}><option value="all">Toda a Baixada Santista</option>{Array.from(new Set(app.groups.map((g) => g.city))).map((c) => <option key={c}>{c}</option>)}</select></Field></div>
      <div className="section-heading"><h2><Swords />Grupos na região</h2><span className="section-count">{groups.length} disponíveis</span></div>
      {!app.actor.admin && <p className="panel-note mb-4">Só o organizador do seu grupo pode enviar e responder desafios.</p>}
      {groups.length ? <div className="challenge-directory">{groups.map((g) => {
        const record = challengeHistory(g.id, app.items);
        return <article className="directory-group" key={g.id}><div className="directory-group-top"><GroupCrest group={g} official={g.id === app.groups[0]?.id} /><div><h2>{g.name}</h2><span><MapPin />{g.city}</span></div></div><p className="directory-schedule"><CalendarDays />{g.schedule}</p><div className="directory-stats"><div><span>Nível médio</span><strong>{g.level.toFixed(1)}<small> / 5</small></strong></div><div><span><Trophy />Histórico</span><strong>{g.wins + record.wins}<small>V</small> · {g.losses + record.losses}<small>D</small> · {g.draws + record.draws}<small>E</small></strong></div></div><Button className="w-full" disabled={!app.actor.admin} onClick={() => setTarget(g)}><Swords />Desafiar grupo<ArrowUpRight className="ml-auto" /></Button></article>;
      })}</div> : <Empty icon={<Search />} heading="Nenhum grupo por aqui" description="Não encontramos grupos com esses filtros." ><Button variant="outline" onClick={() => { setSearch(""); setCity("all"); }}>Limpar filtros</Button></Empty>}
    </> : <>
      <div className="section-heading"><h2>{tab === "received" ? <Inbox /> : tab === "sent" ? <Send /> : <History />}{tab === "received" ? "Convites recebidos" : tab === "sent" ? "Convites enviados" : "Confrontos finalizados"}</h2>{tab !== "history" && <Field label="Status do convite"><select value={status} onChange={(e) => { const value = e.target.value; if (value === "all" || value === "pending" || value === "accepted" || value === "declined") setStatus(value); }}><option value="all">Todos</option><option value="pending">Pendente</option><option value="accepted">Aceito</option><option value="declined">Recusado</option></select></Field>}</div>
      {listed.length ? <div className="challenge-list">{listed.map((c) => <ChallengeCard key={c.id} challenge={c} onScore={() => setScore(c)} onShare={() => setShare(c)} onValidate={() => setValidate(c)} />)}</div> : <Empty icon={<Swords />} heading={tab === "history" ? "O próximo capítulo é em campo" : "Nenhum convite nesta lista"} description={tab === "history" ? "Os placares oficializados aparecem aqui." : "Novos desafios aparecerão aqui quando forem enviados."}><Button variant="outline" onClick={() => setTab("discover")}>Encontrar grupos</Button></Empty>}
    </>}
    <CreateChallengeDialog key={target?.id ?? "none"} target={target} onClose={() => setTarget(null)} />
    <ScoreDialog key={score?.id ?? "none"} challenge={score} onClose={() => setScore(null)} />
    <ValidateDialog challenge={validate} onClose={() => setValidate(null)} />
    <ShareCard open={share !== null} onClose={() => setShare(null)} title="Confronto BoraFut FC" subtitle="Card do exemplo para compartilhar no WhatsApp." filename="borafut-confronto" text={`${sharedHome?.name} × ${sharedAway?.name} · BoraFut FC`}>
      {share && <><div className="confrontation"><div><GroupCrest group={sharedHome} official={sharedHome?.id === app.groups[0]?.id} /><h3>{sharedHome?.name}</h3></div><strong className="confrontation-score">{share.score ? `${share.score.home} × ${share.score.away}` : "VS"}</strong><div><GroupCrest group={sharedAway} official={sharedAway?.id === app.groups[0]?.id} /><h3>{sharedAway?.name}</h3></div></div><p className="share-match-status">{share.status === "accepted" && !share.score ? "Confronto Confirmado" : share.score && share.status !== "finished" ? "Placar aguardando validação" : statusLabels[share.status]}</p><p className="share-match-meta">{challengeDate(share.startsAt)}<br />{share.venue}</p><span className="share-example">Confronto de exemplo</span></>}
    </ShareCard>
  </>;
}
