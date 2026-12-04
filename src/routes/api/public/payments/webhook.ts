import { createFileRoute } from "@tanstack/react-router";

// Placeholder for Mercado Pago / Asaas notifications. Before enabling: verify the
// provider signature, then mark the charge paid with the admin client.
export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async () => new Response("Gateway de pagamento não configurado", { status: 501 }),
    },
  },
});
