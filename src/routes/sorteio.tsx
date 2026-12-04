import { createFileRoute } from "@tanstack/react-router";
import { DrawPage } from "@/features/football/draw-page";
import { pageHead } from "@/features/football/queries";
export const Route = createFileRoute("/sorteio")({
  head: () =>
    pageHead(
      "Sorteio de times",
      "Times aleatórios, por posição ou equilibrados para os jogadores confirmados da sua pelada.",
    ),
  component: DrawPage,
});
