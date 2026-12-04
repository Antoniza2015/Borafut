import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useFootball } from "@/features/football/context";
import { ChallengesContext } from "./context";
import type { ChallengeActor, ChallengeCommand } from "./domain";
import { createLocalChallengeRepository, exampleChallenges, exampleGroups } from "./repository";
export function ChallengesProvider({ children }: { children: ReactNode }) {
  const app = useFootball();
  const ownId = app.demo ? "example-borafut" : app.w.group.id;
  return <ChallengeScope key={`${app.user?.id ?? "guest"}/${ownId}`} ownId={ownId} ownName={app.demo ? "BoraFut Santos" : app.w.group.name} prototype={app.demo} admin={app.admin}>{children}</ChallengeScope>;
}
function ChallengeScope({ children, ownId, ownName, prototype, admin }: { children: ReactNode; ownId: string; ownName: string; prototype: boolean; admin: boolean }) {
  const [groups] = useState(() => exampleGroups(ownId, ownName));
  const [items, setItems] = useState(() => exampleChallenges(ownId));
  const [repository] = useState(() => createLocalChallengeRepository(items));
  const [exampleActor, setExampleActor] = useState<ChallengeActor>({ groupId: ownId, admin: true });
  const [busy, setBusy] = useState(false);
  const actor = prototype ? exampleActor : { groupId: ownId, admin };
  async function execute(command: ChallengeCommand) {
    if (busy) return false;
    setBusy(true);
    try {
      setItems(await repository.execute(command, actor));
      toast.success(command.type === "create" ? "Convite enviado no exemplo!" : "Confronto atualizado no exemplo!");
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar.");
      return false;
    } finally { setBusy(false); }
  }
  return <ChallengesContext.Provider value={{ groups, items, actor, prototype, busy, setExampleActor, execute }}>{children}</ChallengesContext.Provider>;
}
