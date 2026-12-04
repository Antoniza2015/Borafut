import { createFileRoute } from "@tanstack/react-router";
import { RatingsPage } from "@/features/football/ratings-page";
import { pageHead } from "@/features/football/queries";
export const Route = createFileRoute("/avaliacoes")({
  head: () =>
    pageHead(
      "Avaliações",
      "Avalie quem jogou, registre gols e assistências e descubra o craque da partida.",
    ),
  component: RatingsPage,
});
