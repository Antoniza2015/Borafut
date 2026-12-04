import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DEMO_GROUP, workspaceSchema } from "./domain";
export const getDemo = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) throw new Error("A conexão do aplicativo está indisponível.");
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data, error } = await client.rpc("workspace", { g: DEMO_GROUP });
  if (error) throw new Error(error.message);
  return workspaceSchema.parse(data);
});
export const getAccountWorkspace = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ groupId: z.string().uuid().nullable() }))
  .handler(async ({ data, context }) => {
    const { data: groups, error } = await context.supabase
      .from("groups")
      .select("*")
      .eq("is_demo", false);
    if (error) throw new Error(error.message);
    const selected = groups.find((g) => g.id === data.groupId) ?? groups[0];
    if (!selected) return { groups, workspace: null, admin: false };
    const { data: workspace, error: failure } = await context.supabase.rpc("workspace", {
      g: selected.id,
    });
    if (failure) throw new Error(failure.message);
    const { data: admin } = await context.supabase.rpc("is_group_admin", { g: selected.id });
    return { groups, workspace: workspaceSchema.parse(workspace), admin: admin === true };
  });
