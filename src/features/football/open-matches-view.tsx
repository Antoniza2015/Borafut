import { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin, Users, Check, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useFootball } from "./context";
import { Field } from "./shared";

interface OpenMatchRow {
  id: string;
  group_id: string;
  group_name: string;
  starts_at: string;
  venue: string;
  address: string;
  city: string;
  avulso_fee: number;
  line_limit: number;
  keeper_limit: number;
  confirmed_line: number;
  confirmed_keepers: number;
}

export function OpenMatchesView() {
  const app = useFootball();
  const [city, setCity] = useState("Santos");
  const [matches, setMatches] = useState<OpenMatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  async function loadMatches() {
    setLoading(true);
    let query = supabase
      .from("open_avulso_matches" as never)
      .select("*")
      .order("starts_at", { ascending: true });

    if (city.trim()) {
      query = query.ilike("city", `%${city.trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      toast.error(error.message);
    } else {
      setMatches((data as unknown as OpenMatchRow[]) ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadMatches();
  }, [city]);

  async function handleJoin(match: OpenMatchRow) {
    setJoiningId(match.id);
    await app.run(async () => {
      const { data, error } = await supabase.rpc("join_open_match_as_avulso" as never, {
        p_game: match.id,
      } as never);
      if (error) throw new Error(error.message);
      toast.success(
        data === "confirmed"
          ? "Vaga confirmada! Você entrou na pelada."
          : "Você entrou na lista de espera desta pelada.",
      );
      app.select(match.group_id);
    });
    setJoiningId(null);
  }

  return (
    <div className="w-full space-y-4 text-left">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Field label="Filtrar por cidade">
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex.: Santos, São Vicente..."
            />
          </Field>
        </div>
        <Button type="button" variant="outline" size="icon" onClick={loadMatches} title="Atualizar">
          <RefreshCw className={loading ? "animate-spin" : ""} />
        </Button>
      </div>

      {loading ? (
        <p className="text-muted-foreground py-6 text-center text-xs">
          Buscando peladas precisando de avulsos...
        </p>
      ) : matches.length === 0 ? (
        <div className="border-border rounded-lg border p-6 text-center">
          <p className="text-sm font-medium">Nenhuma pelada aberta em {city || "sua região"} agora.</p>
          <p className="text-muted-foreground mt-1 text-xs">
            Tente limpar o filtro de cidade ou volte mais perto do horário dos jogos.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((m) => {
            const lineLeft = Math.max(0, m.line_limit - Number(m.confirmed_line));
            const keepersLeft = Math.max(0, m.keeper_limit - Number(m.confirmed_keepers));
            const dateStr = new Intl.DateTimeFormat("pt-BR", {
              weekday: "short",
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(m.starts_at));

            return (
              <div
                key={m.id}
                className="border-border bg-card flex flex-col gap-3 rounded-lg border p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-primary text-[11px] font-semibold uppercase">
                      {m.group_name} · {m.city}
                    </span>
                    <h3 className="text-base font-bold">{m.venue}</h3>
                    {m.address && (
                      <p className="text-muted-foreground flex items-center gap-1 text-xs">
                        <MapPin className="h-3.5 w-3.5" /> {m.address}
                      </p>
                    )}
                  </div>
                  <span className="bg-primary/15 text-primary rounded px-2 py-1 text-xs font-bold">
                    {Number(m.avulso_fee) > 0
                      ? `R$ ${Number(m.avulso_fee).toFixed(2).replace(".", ",")}`
                      : "Grátis / A combinar"}
                  </span>
                </div>

                <div className="text-muted-foreground flex flex-wrap gap-4 text-xs">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" /> {dateStr}h
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {lineLeft} vagas linha · {keepersLeft} goleiro
                  </span>
                </div>

                <Button
                  className="w-full"
                  disabled={app.busy || joiningId === m.id}
                  onClick={() => handleJoin(m)}
                >
                  <Check />
                  {joiningId === m.id ? "Entrando..." : "Jogar como avulso"}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}