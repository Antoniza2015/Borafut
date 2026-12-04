import { createFileRoute } from "@tanstack/react-router";
import { ChallengesPage } from "@/features/challenges/page";
import { pageHead } from "@/features/football/queries";
export const Route = createFileRoute("/desafios")({
  head: () => pageHead("Desafios (Contra)", "Encontre grupos de society, combine amistosos e acompanhe convites e placares no BoraFut FC."),
  component: ChallengesPage,
});
