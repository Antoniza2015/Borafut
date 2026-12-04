import { createFileRoute } from "@tanstack/react-router";
import { RankingPage } from "@/features/football/ranking-page";
import { pageHead } from "@/features/football/queries";
export const Route = createFileRoute("/ranking")({
  head: () =>
    pageHead(
      "Ranking mensal",
      "As melhores notas, os artilheiros e os jogadores mais presentes do BoraFut FC.",
    ),
  component: RankingPage,
});
