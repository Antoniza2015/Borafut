// Pure finance helpers shared by the Financeiro screen and tests.
export type ChargeStatus = "pending" | "awaiting" | "paid";
export const chargeLabel: Record<ChargeStatus, string> = {
  pending: "Pendente",
  awaiting: "Aguardando Confirmação",
  paid: "Pago",
};
export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Same rule as the create_monthly_fee RPC: total split evenly, rounded to cents. */
export function splitShare(total: number, monthlyPlayers: number) {
  if (monthlyPlayers <= 0) throw new Error("Nenhum mensalista no grupo");
  return Math.round((total / monthlyPlayers) * 100) / 100;
}

export function fundBalance(entries: { kind: string; amount: number; status: string }[]) {
  const raised = entries
    .filter((e) => e.kind === "in" && e.status === "confirmed")
    .reduce((s, e) => s + e.amount, 0);
  const spent = entries.filter((e) => e.kind === "out").reduce((s, e) => s + e.amount, 0);
  return { raised, spent, balance: raised - spent };
}

function field(id: string, value: string) {
  return id + String(value.length).padStart(2, "0") + value;
}
function crc16(payload: string) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
  }
  return (crc & 0xffff).toString(16).toUpperCase().padStart(4, "0");
}
const clean = (s: string, max: number) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 ]/g, "").slice(0, max) || "BORAFUT FC";

/** Static Pix "copia e cola" (BR Code) payload for the group key and amount. */
export function pixPayload(key: string, name: string, amount: number, city = "BRASIL") {
  const body =
    field("00", "01") +
    field("26", field("00", "br.gov.bcb.pix") + field("01", key.trim())) +
    field("52", "0000") +
    field("53", "986") +
    (amount > 0 ? field("54", amount.toFixed(2)) : "") +
    field("58", "BR") +
    field("59", clean(name, 25)) +
    field("60", clean(city, 15)) +
    field("62", field("05", "***")) +
    "6304";
  return body + crc16(body);
}
