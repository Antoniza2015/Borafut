import { createContext, useContext, type Context } from "react";
import type { User } from "@supabase/supabase-js";
import type { Workspace, Member, Match } from "./domain";

export interface AppState {
  w: Workspace;
  user: User | null;
  admin: boolean;
  demo: boolean;
  loading: boolean;
  me: Member | undefined;
  match: Match | undefined;
  busy: boolean;
  groups: { id: string; name: string }[];
  selected: string | null;
  select: (id: string | null) => void;
  refresh: () => Promise<void>;
  selectMatch: (id: string) => void;
  demoPlayer: (id: string) => void;
  demoAdmin: (value: boolean) => void;
  run: (operation: () => Promise<void>) => Promise<boolean>;
  updateDemo: (fn: (w: Workspace) => Workspace) => void;
  confirm: (going: boolean) => Promise<void>;
  action: (action: "release" | "close") => Promise<void>;
  rate: (target: string, score: number) => Promise<void>;
  stats: (member: string, goals: number, assists: number) => Promise<void>;
}

// Keep context identity when Vite replaces this module. Never cache workspace data
// globally: only the context object is retained, and only in development HMR data.
const retainedContext = import.meta.hot?.data?.["footballContext"] as
  Context<AppState | null> | undefined;
export const AppContext = retainedContext ?? createContext<AppState | null>(null);
if (import.meta.hot?.data) import.meta.hot.data["footballContext"] = AppContext;

export function useFootball() {
  const value = useContext(AppContext);
  if (!value) throw new Error("Workspace indisponível");
  return value;
}
