import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppProvider } from "@/features/football/provider";
import { useFootball } from "@/features/football/context";
import type { Workspace } from "@/features/football/domain";

vi.mock("@/features/football/data.functions", () => ({ getAccountWorkspace: vi.fn() }));
vi.mock("@/features/football/queries", () => ({
  demoQuery: { queryKey: ["context-test"], queryFn: vi.fn(), staleTime: Infinity },
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));
const workspace: Workspace = {
  group: { id: "g", name: "Group A", invite_code: "example", is_demo: true },
  members: [],
  matches: [],
  attendance: [],
  ratings: [],
  stats: [],
  draws: [],
};
function Consumer() {
  const { w, updateDemo } = useFootball();
  return (
    <>
      <output aria-label="Current workspace">{w.group.id}</output>
      <button
        onClick={() =>
          updateDemo((current) => ({ ...current, group: { ...current.group, id: "updated" } }))
        }
      >
        Update workspace
      </button>
    </>
  );
}
afterEach(cleanup);
describe("Shared football context", () => {
  it("connects consumers to the provider and delivers updates after a parent rerender", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["context-test"], workspace);
    const tree = (version: number) => (
      <QueryClientProvider client={client}>
        <section data-version={version}>
          <AppProvider user={null}>
            <Consumer />
          </AppProvider>
        </section>
      </QueryClientProvider>
    );
    const view = render(tree(1));
    expect(screen.getByLabelText("Current workspace").textContent).toBe("g");
    fireEvent.click(screen.getByRole("button", { name: "Update workspace" }));
    view.rerender(tree(2));
    expect(screen.getByLabelText("Current workspace").textContent).toBe("updated");
    client.clear();
  });
  it("keeps independent providers isolated rather than sharing workspace state globally", () => {
    const first = new QueryClient(),
      second = new QueryClient();
    first.setQueryData(["context-test"], workspace);
    second.setQueryData(["context-test"], {
      ...workspace,
      group: { ...workspace.group, id: "second" },
    });
    render(
      <>
        <QueryClientProvider client={first}>
          <AppProvider user={null}>
            <Consumer />
          </AppProvider>
        </QueryClientProvider>
        <QueryClientProvider client={second}>
          <AppProvider user={null}>
            <Consumer />
          </AppProvider>
        </QueryClientProvider>
      </>,
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Update workspace" })[0] ??
        screen.getByRole("button", { name: "Update workspace" }),
    );
    expect(screen.getAllByLabelText("Current workspace").map((e) => e.textContent)).toEqual([
      "updated",
      "second",
    ]);
    first.clear();
    second.clear();
  });
});
