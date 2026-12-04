import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { QRCodeSVG } from "qrcode.react";
import { Wallet, PiggyBank, Copy, Check, CreditCard, QrCode, Plus, ArrowDownLeft, ArrowUpRight, Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useFootball } from "./context";
import { GroupBar, Field, Empty } from "./shared";
import { monthKey, matchDate } from "./domain";
import { brl, chargeLabel, fundBalance, pixPayload, splitShare, type ChargeStatus } from "./finance";
import { createCardCheckout } from "./payments.functions";

type Pay = { kind: "charge" | "fund"; id: string; amount: number; title: string };

function useFinance(groupId: string) {
  return useQuery({
    queryKey: ["football", "finance", groupId],
    queryFn: async () => {
      const [g, fees, funds] = await Promise.all([
        supabase.from("groups").select("pix_key").eq("id", groupId).single(),
        supabase.from("monthly_fees").select("*, fee_charges(*)").eq("group_id", groupId).order("created_at", { ascending: false }),
        supabase.from("group_fund").select("*, group_fund_entries(*)").eq("group_id", groupId).order("created_at", { ascending: false }),
      ]);
      const err = g.error ?? fees.error ?? funds.error;
      if (err) throw new Error(err.message);
      return { pix: g.data?.pix_key ?? "", fees: fees.data ?? [], funds: funds.data ?? [] };
    },
  });
}

export function FinancePage() {
  const app = useFootball();
  const groupId = app.w.group.id;
  const finance = useFinance(groupId);
  const qc = useQueryClient();
  const [pay, setPay] = useState<Pay | null>(null);
  const [modal, setModal] = useState<"fee" | "match" | "fund" | "expense" | "pix" | null>(null);
  const [fundId, setFundId] = useState("");
  const [amount, setAmount] = useState("");
  const [text, setText] = useState("");
  const [month, setMonth] = useState(monthKey(new Date().toISOString()));
  const [matchId, setMatchId] = useState(app.w.matches[0]?.id ?? "");
  const name = (id: string | null) => app.w.members.find((m) => m.id === id)?.nickname ?? "Organizador";
  const monthly = app.w.members.filter((m) => m.player_type === "Mensalista").length;

  async function rpc(fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) {
    const done = await app.run(async () => {
      const { error } = await fn();
      if (error) throw new Error(error.message);
      await qc.invalidateQueries({ queryKey: ["football", "finance", groupId] });
      toast.success(ok);
    });
    if (done) {
      setModal(null);
      setAmount("");
      setText("");
    }
    return done;
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = Number(amount.replace(",", "."));
    if (modal === "fee") void rpc(() => supabase.rpc("create_monthly_fee", { p_group: groupId, p_month: month, p_total: value }), "Rateio lançado!");
    if (modal === "match") void rpc(() => supabase.rpc("create_match_fee", { p_match: matchId, p_amount: value }), "Cobrança avulsa lançada!");
    if (modal === "fund") void rpc(() => supabase.rpc("create_fund", { p_group: groupId, p_title: text, p_target: value }), "Caixinha criada!");
    if (modal === "expense") void rpc(() => supabase.rpc("fund_expense", { p_fund: fundId, p_amount: value, p_description: text }), "Gasto lançado.");
    if (modal === "pix") void rpc(() => supabase.rpc("set_pix_key", { p_group: groupId, p_key: text }), "Chave Pix salva.");
  }

  const data = finance.data;
  return (
    <>
      <GroupBar />
      <div className="title-row">
        <div>
          <h1 className="page-title">Financeiro da resenha.</h1>
          <p className="page-description">Quadra paga, churrasco garantido.</p>
        </div>
        {app.admin && (
          <Button variant="outline" size="sm" onClick={() => { setText(data?.pix ?? ""); setModal("pix"); }}>
            <Settings /> Chave Pix
          </Button>
        )}
      </div>
      {finance.isPending ? (
        <p className="text-muted-foreground">Carregando…</p>
      ) : finance.error || !data ? (
        <p className="auth-error">Não foi possível carregar o financeiro.</p>
      ) : (
        <div className="finance-grid">
          <section className="side-panel">
            <div className="panel-top">
              <h3><Wallet /> Rateio da quadra</h3>
              {app.admin && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setModal("fee")}><Plus /> Mensal</Button>
                  <Button size="sm" variant="outline" onClick={() => setModal("match")}><Plus /> Avulso</Button>
                </div>
              )}
            </div>
            {data.fees.length === 0 && <Empty icon={<Wallet />} heading="Sem cobranças" description="Nenhuma cobrança lançada ainda." />}
            {data.fees.map((fee) => (
              <div key={fee.id} className="finance-block">
                <div className="finance-head">
                  <strong>{fee.kind === "monthly" ? `Mensalidade ${fee.month.split("-").reverse().join("/")}` : `Avulso · ${matchDate(app.w.matches.find((m) => m.id === fee.match_id) ?? app.w.matches[0]!)}`}</strong>
                  <span>{brl(Number(fee.total_amount))}</span>
                </div>
                <ul className="finance-list">
                  {fee.fee_charges.map((c) => {
                    const mine = app.me?.id === c.member_id;
                    const status = c.status as ChargeStatus;
                    return (
                      <li key={c.id}>
                        <span className="finance-name">{name(c.member_id)}</span>
                        <span>{brl(Number(c.amount))}</span>
                        <span className="charge-status" data-status={status}>{chargeLabel[status]}</span>
                        {mine && status === "pending" && (
                          <Button size="sm" onClick={() => setPay({ kind: "charge", id: c.id, amount: Number(c.amount), title: "Mensalidade" })}>Pagar</Button>
                        )}
                        {app.admin && status === "awaiting" && (
                          <Button size="sm" variant="outline" onClick={() => rpc(() => supabase.rpc("confirm_fee_payment", { p_charge: c.id }), "Pagamento confirmado!")}>
                            <Check /> Aprovar
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
          <section className="side-panel">
            <div className="panel-top">
              <h3><PiggyBank /> Caixinha</h3>
              {app.admin && <Button size="sm" onClick={() => { setText(""); setModal("fund"); }}><Plus /> Nova meta</Button>}
            </div>
            {data.funds.length === 0 && <Empty icon={<PiggyBank />} heading="Sem caixinha" description="Nenhuma caixinha criada ainda." />}
            {data.funds.map((fund) => {
              const entries = fund.group_fund_entries.map((e) => ({ ...e, amount: Number(e.amount) }));
              const b = fundBalance(entries);
              const pct = Math.min(100, Math.round((b.raised / Number(fund.target)) * 100));
              return (
                <div key={fund.id} className="finance-block">
                  <div className="finance-head">
                    <strong>{fund.title}</strong>
                    <span>{brl(b.raised)} / {brl(Number(fund.target))}</span>
                  </div>
                  <div className="fund-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div style={{ width: `${pct}%` }} />
                  </div>
                  <p className="panel-note">{pct}% da meta · Saldo {brl(b.balance)} · Gastos {brl(b.spent)}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => { setAmount(""); setPay({ kind: "fund", id: fund.id, amount: 0, title: fund.title }); }}>Pagar / Contribuir</Button>
                    {app.admin && <Button size="sm" variant="outline" onClick={() => { setFundId(fund.id); setText(""); setModal("expense"); }}>Lançar gasto</Button>}
                  </div>
                  <ul className="finance-list">
                    {[...entries].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((e) => (
                      <li key={e.id}>
                        {e.kind === "in" ? <ArrowDownLeft className="text-primary" /> : <ArrowUpRight className="text-destructive" />}
                        <span className="finance-name">{e.kind === "in" ? name(e.member_id) : e.description}</span>
                        <span>{e.kind === "out" ? "−" : "+"}{brl(e.amount)}</span>
                        {e.kind === "in" && <span className="charge-status" data-status={e.status === "confirmed" ? "paid" : "awaiting"}>{e.status === "confirmed" ? "Confirmado" : "Aguardando Confirmação"}</span>}
                        {app.admin && e.status === "awaiting" && (
                          <Button size="sm" variant="outline" onClick={() => rpc(() => supabase.rpc("confirm_fund_entry", { p_entry: e.id }), "Contribuição confirmada!")}><Check /> Aprovar</Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        </div>
      )}
      <Dialog open={modal !== null} onOpenChange={(o) => !o && setModal(null)}>
        <DialogContent>
          <DialogTitle>
            {{ fee: "Rateio mensal", match: "Cobrança avulsa", fund: "Nova caixinha", expense: "Lançar gasto", pix: "Chave Pix do grupo" }[modal ?? "fee"]}
          </DialogTitle>
          <DialogDescription>
            {modal === "fee" ? `Dividido entre ${monthly} mensalista(s).` : "Resenha FC"}
          </DialogDescription>
          <form onSubmit={submit} className="modal-body">
            {modal === "fee" && <Field label="Mês"><input type="month" required value={month} onChange={(e) => setMonth(e.target.value)} /></Field>}
            {modal === "match" && (
              <Field label="Partida">
                <select value={matchId} onChange={(e) => setMatchId(e.target.value)}>
                  {app.w.matches.map((m) => <option key={m.id} value={m.id}>{matchDate(m)} · {m.venue}</option>)}
                </select>
              </Field>
            )}
            {(modal === "fund" || modal === "expense" || modal === "pix") && (
              <Field label={modal === "pix" ? "Chave Pix" : modal === "fund" ? "Nome da meta" : "Descrição"}>
                <input required minLength={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={modal === "fund" ? "Churrasco Fim de Mês" : undefined} />
              </Field>
            )}
            {modal !== "pix" && (
              <Field label={modal === "fee" ? "Custo total da quadra (R$)" : modal === "match" ? "Valor por avulso (R$)" : modal === "fund" ? "Meta (R$)" : "Valor (R$)"}>
                <input required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" />
              </Field>
            )}
            {modal === "fee" && monthly > 0 && Number(amount.replace(",", ".")) > 0 && (
              <p className="panel-note">{brl(splitShare(Number(amount.replace(",", ".")), monthly))} por mensalista</p>
            )}
            <Button type="submit" disabled={app.busy}>Salvar</Button>
          </form>
        </DialogContent>
      </Dialog>
      {pay && <PayDialog pay={pay} pix={data?.pix ?? ""} groupName={app.w.group.name} onClose={() => setPay(null)} onReported={rpc} />}
    </>
  );
}

function PayDialog({ pay, pix, groupName, onClose, onReported }: {
  pay: Pay; pix: string; groupName: string; onClose: () => void;
  onReported: (fn: () => PromiseLike<{ error: { message: string } | null }>, ok: string) => Promise<boolean>;
}) {
  const [method, setMethod] = useState<"pix" | "card">("pix");
  const [value, setValue] = useState(pay.amount ? String(pay.amount) : "");
  const amount = pay.kind === "charge" ? pay.amount : Number(value.replace(",", ".")) || 0;
  const code = pix ? pixPayload(pix, groupName, amount) : "";
  const card = useServerFn(createCardCheckout);
  async function copy() {
    try { await navigator.clipboard.writeText(pix); toast.success("Chave Pix copiada!"); }
    catch { toast.error("Não foi possível copiar."); }
  }
  async function sent() {
    if (amount <= 0) {
      toast.error("Informe o valor.");
      return;
    }
    const ok = await onReported(
      () => pay.kind === "charge"
        ? supabase.rpc("report_fee_payment", { p_charge: pay.id, p_method: "pix" })
        : supabase.rpc("contribute_fund", { p_fund: pay.id, p_amount: amount }),
      "Enviado! Aguardando confirmação do organizador.",
    );
    if (ok) onClose();
  }
  async function payCard() {
    if (amount <= 0) {
      toast.error("Informe o valor.");
      return;
    }
    const r = await card({ data: { kind: pay.kind, id: pay.id, amount } });
    toast.info(r.message);
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogTitle>Pagar · {pay.title}</DialogTitle>
        <DialogDescription>{pay.kind === "charge" ? brl(pay.amount) : "Escolha o valor da contribuição"}</DialogDescription>
        <div className="modal-body">
          {pay.kind === "fund" && <Field label="Valor (R$)"><input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="0,00" /></Field>}
          <div className="segmented">
            <Button type="button" variant="ghost" data-active={method === "pix"} onClick={() => setMethod("pix")}><QrCode /> Pix</Button>
            <Button type="button" variant="ghost" data-active={method === "card"} onClick={() => setMethod("card")}><CreditCard /> Cartão</Button>
          </div>
          {method === "pix" ? (
            pix ? (
              <>
                <div className="pix-qr"><QRCodeSVG value={code} size={180} marginSize={2} /></div>
                <Field label="Chave Pix do grupo"><input readOnly value={pix} /></Field>
                <Button variant="outline" onClick={copy}><Copy /> Copiar Chave Pix</Button>
                <Button onClick={sent}><Check /> Já fiz o Pix (Enviar Comprovante)</Button>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">O organizador ainda não configurou a chave Pix do grupo.</p>
            )
          ) : (
            <>
              <Field label="Número do cartão"><input disabled placeholder="0000 0000 0000 0000" /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Validade"><input disabled placeholder="MM/AA" /></Field>
                <Field label="CVV"><input disabled placeholder="123" /></Field>
              </div>
              <Button onClick={payCard}><CreditCard /> Pagar {amount > 0 ? brl(amount) : ""}</Button>
              <p className="panel-note">Em breve via Mercado Pago ou Asaas.</p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
