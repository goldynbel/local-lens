import { loadData } from "../lib/data";
import Dashboard from "./dashboard";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { data, source } = await loadData();
  return <Dashboard data={data} source={source} />;
}
