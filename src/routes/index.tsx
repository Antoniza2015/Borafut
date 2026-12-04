import { createFileRoute } from "@tanstack/react-router";
import { MatchPage } from "@/features/football/match-page";
import { pageHead } from "@/features/football/queries";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Partida",
      "Confirme presença, acompanhe as vagas e organize a próxima pelada no BoraFut FC.",
    ),
  component: MatchPage,
});
