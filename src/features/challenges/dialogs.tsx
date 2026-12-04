import { useState, type FormEvent } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, Send, Save, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Field } from "@/features/football/shared";
import { brl as money } from "@/features/football/finance";
import { useChallenges } from "./context";
import { costShares, type ChallengeGroup, type Challenge } from "./domain";
export function CreateChallengeDialog({ target, onClose }: { target: ChallengeGroup | null; onClose: () => void }) {
  const app = useChallenges();
  const [date, setDate] = useState<Date | undefined>(() => new Date(Date.now() + 86400000));
  const [time, setTime] = useState("20:00");
  const [venue, setVenue] = useState("");
  const [total, setTotal] = useState(240);
  const [share, setShare] = useState(50);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const amounts = costShares(total, share);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!target || !date) { setError("Escolha uma data para o confronto."); return; }
    const startsAt = new Date(`${format(date, "yyyy-MM-dd")}T${time}:00-03:00`).toISOString();
    if (Date.parse(startsAt) <= Date.now()) { setError("Escolha uma data e horário futuros."); return; }
    const success = await app.execute({ type: "create", challenge: { id: crypto.randomUUID(), homeId: app.actor.groupId, awayId: target.id, startsAt, venue, totalCost: total, homeShare: share, message, status: "pending", score: null, approvals: [], officialBy: null } });
    if (success) onClose();
  }
  return <Dialog open={target !== null} onOpenChange={(value) => { if (!value) onClose(); }}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogTitle>Desafiar {target?.name}</DialogTitle>
      <DialogDescription>Convite de exemplo · Horário de Brasília</DialogDescription>
      <form className="modal-body" onSubmit={submit}>
        <div className="form-grid">
          <Field label="Data sugerida">
            <Popover><PopoverTrigger asChild><Button variant="outline" className="justify-start" aria-label="Data sugerida"><CalendarDays />{date ? format(date, "dd/MM/yyyy") : "Escolher data"}</Button></PopoverTrigger>
              <PopoverContent className="w-auto p-0 pointer-events-auto" align="start"><Calendar mode="single" locale={ptBR} selected={date} onSelect={setDate} disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }} className="pointer-events-auto" /></PopoverContent>
            </Popover>
          </Field>
          <Field label="Horário sugerido"><input type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        </div>
        <Field label="Local / Arena Society"><input required minLength={3} maxLength={100} value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Ex.: Arena da Vila, Santos" /></Field>
        <div className="form-grid">
          <Field label="Custo total da quadra (R$)"><input type="number" min={0} step="0.01" required value={total} onChange={(e) => setTotal(Number(e.target.value))} /></Field>
          <Field label="Divisão entre os grupos"><select value={share} onChange={(e) => setShare(Number(e.target.value))}><option value={50}>50 / 50</option><option value={100}>Mandante paga tudo</option><option value={0}>Visitante paga tudo</option><option value={60}>60 / 40</option><option value={40}>40 / 60</option></select></Field>
        </div>
        <p className="challenge-cost">Seu grupo: <strong>{money(amounts.home)}</strong> · Adversário: <strong>{money(amounts.away)}</strong></p>
        <Field label="Mensagem (opcional)"><textarea className="challenge-message" maxLength={500} rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Bora fazer um contra?" /></Field>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <Button type="submit" disabled={app.busy || !app.actor.admin}><Send />Enviar desafio</Button>
      </form>
    </DialogContent>
  </Dialog>;
}
export function ScoreDialog({ challenge, onClose }: { challenge: Challenge | null; onClose: () => void }) {
  const app = useChallenges();
  const [home, setHome] = useState(challenge?.score?.home ?? 0);
  const [away, setAway] = useState(challenge?.score?.away ?? 0);
  const homeGroup = app.groups.find((g) => g.id === challenge?.homeId);
  const awayGroup = app.groups.find((g) => g.id === challenge?.awayId);
  return <Dialog open={challenge !== null} onOpenChange={(value) => { if (!value) onClose(); }}>
    <DialogContent><DialogTitle>Placar do confronto</DialogTitle><DialogDescription>O resultado aguarda a confirmação dos dois grupos ou a validação do mandante.</DialogDescription>
      <form className="modal-body" onSubmit={async (e) => { e.preventDefault(); if (challenge && await app.execute({ type: "score", id: challenge.id, home, away })) onClose(); }}>
        <div className="form-grid"><Field label={`${homeGroup?.name ?? "Mandante"} · Gols`}><input type="number" min={0} step={1} required value={home} onChange={(e) => setHome(Number(e.target.value))} /></Field><Field label={`${awayGroup?.name ?? "Visitante"} · Gols`}><input type="number" min={0} step={1} required value={away} onChange={(e) => setAway(Number(e.target.value))} /></Field></div>
        <Button disabled={app.busy} type="submit"><Save />Salvar placar</Button>
      </form>
    </DialogContent>
  </Dialog>;
}
export function ValidateDialog({ challenge, onClose }: { challenge: Challenge | null; onClose: () => void }) {
  const app = useChallenges();
  return <Dialog open={challenge !== null} onOpenChange={(value) => { if (!value) onClose(); }}><DialogContent>
    <DialogTitle>Oficializar como mandante?</DialogTitle><DialogDescription>O placar {challenge?.score?.home} × {challenge?.score?.away} entrará no histórico, mesmo sem a confirmação do visitante. Depois de oficializado, não pode ser editado neste exemplo.</DialogDescription>
    <Button disabled={app.busy} onClick={async () => { if (challenge && await app.execute({ type: "validate-home", id: challenge.id })) onClose(); }}><ShieldCheck />Oficializar resultado</Button>
    <Button variant="outline" onClick={onClose}>Cancelar</Button>
  </DialogContent></Dialog>;
}
