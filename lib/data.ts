import demo from "./demo-data.json";
import type { Dataset } from "./simulation";

const demoData = demo as Dataset;

export async function loadData(): Promise<{ data: Dataset; source: "supabase" | "demo" | "fallback" }> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url && !key) return { data: demoData, source: "demo" };
  try {
    if (!url || !key?.startsWith("sb_publishable_")) throw new Error("Configure the project URL and publishable key.");
    async function rows<K extends keyof Dataset>(table: K, order: string): Promise<Dataset[K]> {
      const response = await fetch(new URL(`/rest/v1/ll_${table}?select=*&order=${order}`, url), {
        headers: { apikey: key! },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) throw new Error(`Reading ll_${table} returned HTTP ${response.status}.`);
      return response.json();
    }
    const [markets, requirements, dependencies, scenarios] = await Promise.all([
      rows("markets", "position,id"), rows("requirements", "market_id,position,id"),
      rows("dependencies", "market_id,source_id,target_id"), rows("scenarios", "market_id,position,id"),
    ]);
    if (!markets.length || !markets.every(market =>
      requirements.some(row => row.market_id === market.id) &&
      dependencies.some(row => row.market_id === market.id) &&
      scenarios.some(row => row.market_id === market.id)
    )) throw new Error("The simulation seed is incomplete.");
    return { data: { markets, requirements, dependencies, scenarios }, source: "supabase" };
  } catch (error) {
    console.error("Local Lens database:", error instanceof Error ? error.message : "Database unavailable.");
    return { data: demoData, source: "fallback" };
  }
}
