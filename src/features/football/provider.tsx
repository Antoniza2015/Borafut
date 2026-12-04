import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { demoQuery } from "./queries";
import { getAccountWorkspace } from "./data.functions";
import { AppContext } from "./context";
import { confirmDemo, validateRating, recalculatePresence } from "./domain";
export function AppProvider({ children, user }: { children: ReactNode; user: User | null }) {
  const { data: seed } = useSuspenseQuery(demoQuery);
  const [demoState, setDemoState] = useState(seed);
  const [player, setPlayer] = useState(
    seed.members.find((p) => p.nickname === "Lucas Silva")?.id ?? "",
  );
  const [matchId, setMatchId] = useState<string | null>(null);
  const [demoRole, setDemoRole] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  const getWorkspace = useServerFn(getAccountWorkspace);
  const account = useQuery({
    queryKey: ["football", "account", user?.id, selected],
    queryFn: () => getWorkspace({ data: { groupId: selected } }),
    enabled: !!user,
    retry: false,
    refetchInterval: user ? 30000 : false,
  });
  const [, setClock] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setClock((v) => v + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    setDemoState(seed);
    setSelected(null);
  }, [seed, user?.id]);
  const demo = !user || !account.data?.workspace;
  const w = demo ? demoState : (account.data?.workspace ?? demoState);
  const admin = demo ? demoRole : account.data?.admin === true;
  const me = demo
    ? w.members.find((p) => p.id === player)
    : w.members.find((p) => p.user_id === user?.id);
  const match =
    w.matches.find((m) => m.id === matchId) ??
    w.matches.find((m) => m.status === "open") ??
    w.matches[0];
  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["football", "account"] });
  }
  async function run(operation: () => Promise<void>) {
    if (busy) return false;
    setBusy(true);
    try {
      await operation();
      if (!demo) await refresh();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function confirm(going: boolean) {
    if (!match || !me) return;
    await run(async () => {
      if (demo) setDemoState(confirmDemo(w, match, me, going));
      else {
        const { error } = await supabase.rpc("confirm_presence", {
          p_game: match.id,
          p_going: going,
        });
        if (error) throw new Error(error.message);
      }
      toast.success(going ? "Presença registrada!" : "Você saiu da lista.");
    });
  }
  async function action(action: "release" | "close") {
    if (!match || !admin) return;
    await run(async () => {
      if (demo)
        setDemoState({
          ...w,
          matches: w.matches.map((m) =>
            m.id === match.id
              ? {
                  ...m,
                  ...(action === "close" ? { status: "closed" as const } : { general_open: true }),
                }
              : m,
          ),
        });
      else {
        const { error } = await supabase.rpc("match_action", {
          p_game: match.id,
          p_action: action,
        });
        if (error) throw new Error(error.message);
      }
      toast.success(
        action === "close" ? "Partida encerrada. Avaliações liberadas!" : "Lista geral liberada!",
      );
    });
  }
  async function rate(target: string, score: number) {
    if (!match || !me) return;
    await run(async () => {
      validateRating(w, match, me.id, target, score);
      if (demo)
        setDemoState({
          ...w,
          ratings: [
            ...w.ratings.filter(
              (r) => r.match_id !== match.id || r.rater_id !== me.id || r.target_id !== target,
            ),
            { match_id: match.id, rater_id: me.id, target_id: target, score },
          ],
        });
      else {
        const { error } = await supabase.rpc("rate_player", {
          p_game: match.id,
          p_target: target,
          p_score: score,
        });
        if (error) throw new Error(error.message);
      }
      toast.success("Avaliação salva.");
    });
  }
  async function stats(member: string, goals: number, assists: number) {
    if (!match || !admin) return;
    await run(async () => {
      if (
        match.status !== "closed" ||
        !w.attendance.some(
          (a) => a.match_id === match.id && a.member_id === member && a.status === "confirmed",
        )
      )
        throw new Error("Encerre a partida para lançar estatísticas dos participantes.");
      if (!Number.isInteger(goals) || goals < 0 || !Number.isInteger(assists) || assists < 0)
        throw new Error("Use quantidades inteiras e positivas.");
      if (demo)
        setDemoState({
          ...w,
          stats: [
            ...w.stats.filter((s) => s.match_id !== match.id || s.member_id !== member),
            { match_id: match.id, member_id: member, goals, assists },
          ],
        });
      else {
        const { error } = await supabase.rpc("save_stats", {
          p_game: match.id,
          p_member: member,
          p_goals: goals,
          p_assists: assists,
        });
        if (error) throw new Error(error.message);
      }
      toast.success("Gols e assistências salvos!");
    });
  }
  return (
    <AppContext.Provider
      value={{
        w,
        user,
        admin,
        demo,
        loading: !!user && account.isPending,
        me,
        match,
        busy,
        groups: account.data?.groups ?? [],
        selected,
        select: (id) => {
          setSelected(id);
          setMatchId(null);
        },
        selectMatch: setMatchId,
        refresh,
        demoPlayer: setPlayer,
        demoAdmin: setDemoRole,
        run,
        updateDemo: (fn) =>
          setDemoState((current) => {
            const next = fn(current);
            return {
              ...next,
              attendance: next.matches.reduce(
                (entries, m) => recalculatePresence(entries, next.members, m),
                next.attendance,
              ),
            };
          }),
        confirm,
        action,
        rate,
        stats,
      }}
    >
      {children}
      {account.error && (
        <p className="auth-error text-center">
          Não foi possível carregar seus grupos: {account.error.message}
        </p>
      )}
    </AppContext.Provider>
  );
}
