import {
  CalendarDays,
  MapPin,
  Share2,
  Check,
  X,
  Save,
  ShieldCheck,
  Clock,
  Shield,
  Swords,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/features/football/brand-logo";
import { brl as money } from "@/features/football/finance";
import { useChallenges } from "./context";
import {
  challengeDate,
  costShares,
  statusLabels,
  type Challenge,
  type ChallengeGroup,
} from "./domain";

export function GroupCrest({
  group,
  official = false,
}: {
  group: ChallengeGroup | undefined;
  official?: boolean;
}) {
  return official ? (
    <BrandLogo className="challenge-crest" decorative />
  ) : (
    <div className="group-crest" aria-hidden="true">
      <Shield />
      <span>
        {group?.name
          .split(" ")
          .slice(0, 2)
          .map((x) => x[0])
          .join("") ?? "FC"}
      </span>
    </div>
  );
}

export function ChallengeCard({
  challenge: c,
  onScore,
  onShare,
  onValidate,
}: {
  challenge: Challenge;
  onScore: () => void;
  onShare: () => void;
  onValidate: () => void;
}) {
  const app = useChallenges();
  const home = app.groups.find((g) => g.id === c.homeId);
  const away = app.groups.find((g) => g.id === c.awayId);
  const played = Date.parse(c.startsAt) <= Date.now();
  const amounts = costShares(c.totalCost, c.homeShare);
  const canRespond = app.actor.admin && c.status === "pending" && c.awayId === app.actor.groupId;
  const canScore = app.actor.admin && c.status === "accepted" && played;
  const isConfirmedMatch = c.status === "accepted" || c.status === "finished";

  return (
    <article
      className={`challenge-card overflow-hidden !p-0 ${isConfirmedMatch ? "border-primary/50" : ""}`}
    >
      {/* Banner superior do Confronto */}
      <div
        className={`p-5 ${
          isConfirmedMatch
            ? "bg-gradient-to-br from-[#0f1d38] via-[#172b52] to-[#2b2410] border-b border-primary/30"
            : "border-b border-border/60"
        }`}
      >
        <div className="challenge-card-top mb-4">
          <span className="challenge-status" data-status={c.status}>
            {c.status === "pending" ? <Clock /> : c.status === "declined" ? <X /> : <Swords />}
            {isConfirmedMatch && c.status === "accepted"
              ? "CONTRA CONFIRMADO"
              : statusLabels[c.status]}
          </span>
          <span className="eyebrow">
            {c.homeId === app.actor.groupId ? "Mandante" : "Visitante"}
          </span>
        </div>

        <div className="confrontation !py-2">
          <div>
            <GroupCrest group={home} official={home?.id === app.groups[0]?.id} />
            <h3 className="mt-1">{home?.name}</h3>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Casa
            </span>
          </div>

          <div className="flex flex-col items-center justify-center">
            <strong className="confrontation-score">
              {c.score ? `${c.score.home} × ${c.score.away}` : "VS"}
            </strong>
            {isConfirmedMatch && !c.score && (
              <span className="mt-1 rounded bg-primary/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-primary">
                Oficial
              </span>
            )}
          </div>

          <div>
            <GroupCrest group={away} official={away?.id === app.groups[0]?.id} />
            <h3 className="mt-1">{away?.name}</h3>
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Fora
            </span>
          </div>
        </div>
      </div>

      {/* Corpo de detalhes e ações */}
      <div className="p-5">
        <div className="challenge-details">
          <span>
            <CalendarDays />
            {challengeDate(c.startsAt)}
          </span>
          <span>
            <MapPin />
            {c.venue}
          </span>
        </div>

        <p className="challenge-cost">
          Quadra {money(c.totalCost)} · {c.homeShare}/{100 - c.homeShare}
          <br />
          Seu grupo:{" "}
          <strong>{money(c.homeId === app.actor.groupId ? amounts.home : amounts.away)}</strong>
        </p>

        {c.message && <blockquote className="challenge-quote">“{c.message}”</blockquote>}

        {c.score && (
          <p className="challenge-validation">
            <ShieldCheck />
            {c.status === "finished"
              ? c.officialBy === "both"
                ? "Confirmado pelos dois grupos"
                : "Validado pelo organizador mandante"
              : `Placar não oficial · ${c.approvals.length}/2 confirmações`}
          </p>
        )}

        <div className="challenge-actions">
          {canRespond && (
            <>
              <Button
                size="sm"
                disabled={app.busy || played}
                onClick={() => app.execute({ type: "respond", id: c.id, accept: true })}
              >
                <Check />
                Aceitar
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={app.busy}
                onClick={() => app.execute({ type: "respond", id: c.id, accept: false })}
              >
                <X />
                Recusar
              </Button>
            </>
          )}
          {canScore && (
            <Button variant="outline" size="sm" onClick={onScore}>
              <Save />
              {c.score ? "Editar placar" : "Registrar placar"}
            </Button>
          )}
          {canScore && c.score && !c.approvals.includes(app.actor.groupId) && (
            <Button
              size="sm"
              disabled={app.busy}
              onClick={() => app.execute({ type: "confirm", id: c.id })}
            >
              <Check />
              Confirmar placar
            </Button>
          )}
          {canScore && c.score && c.homeId === app.actor.groupId && (
            <Button variant="outline" size="sm" onClick={onValidate}>
              <ShieldCheck />
              Validar como mandante
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto shrink-0"
            onClick={onShare}
            aria-label={`Compartilhar confronto ${home?.name} e ${away?.name}`}
            title="Compartilhar confronto"
          >
            <Share2 />
          </Button>
        </div>
      </div>
    </article>
  );
}