import { queryOptions } from "@tanstack/react-query";
import { getDemo } from "./data.functions";
export const demoQuery = queryOptions({
  queryKey: ["football", "demo"],
  queryFn: () => getDemo(),
  staleTime: 60000,
});
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · BoraFut FC` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · BoraFut FC` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
