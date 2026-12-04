import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Card checkout entry point. Prepared for Mercado Pago or Asaas: once a gateway key
// is configured, create the checkout here and confirm it in /api/public/payments/webhook.
export const createCardCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ kind: z.enum(["charge", "fund"]), id: z.string().uuid(), amount: z.number().positive() }),
  )
  .handler(async () => {
    const gateway = process.env["MERCADOPAGO_ACCESS_TOKEN"]
      ? "mercadopago"
      : process.env["ASAAS_API_KEY"]
        ? "asaas"
        : null;
    if (!gateway)
      return { ok: false as const, message: "Pagamento com cartão ainda não está disponível. Use o Pix." };
    // TODO: call the gateway API to create a checkout and return its URL.
    return { ok: false as const, message: "Integração com cartão em configuração. Use o Pix." };
  });
