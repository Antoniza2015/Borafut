import { createFileRoute } from "@tanstack/react-router";
import { FinancePage } from "@/features/football/finance-page";
import { pageHead } from "@/features/football/queries";
export const Route = createFileRoute("/financeiro")({
  head: () =>
    pageHead(
      "Financeiro",
      "Rateio da quadra, cobranças avulsas e a caixinha do churrasco da sua pelada.",
    ),
  component: FinancePage,
});
