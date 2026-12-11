"use client";

import { useState } from "react";
import { Building2, FileText, FlaskConical, Globe2, LayoutGrid, Network } from "lucide-react";
import { pageLabels } from "../lib/display-labels";
import { commercialAssetScenario, isLondonFrameRateScenario, scenarioInputs } from "../lib/commercial-asset-scenario";
import CommandCenter from "./command-center";
import ExecutiveBrief from "./executive-brief";
import MarketDomino from "./market-domino";
import MarketProfile from "./market-profile";
import { PROPERTY, type SessionRun } from "./intelligence-ui";
import { assess, type Dataset } from "../lib/simulation";

const tabs = [
  { id: "command", title: pageLabels.command, Icon: LayoutGrid },
  { id: "profile", title: pageLabels.profile, Icon: Globe2 },
  { id: "domino", title: pageLabels.domino, Icon: Network },
  { id: "brief", title: pageLabels.brief, Icon: FileText },
] as const;
type View = typeof tabs[number]["id"];

export default function Dashboard({ data, source }: { data: Dataset; source: "supabase" | "demo" | "fallback" }) {
  const [view, setView] = useState<View>("command");
  const [marketId, setMarketId] = useState(data.markets[0].id);
  const [selectedId, setSelectedId] = useState<string>();
  const [activeId, setActiveId] = useState<string>();
  const [runs, setRuns] = useState<SessionRun[]>([]);
  const market = data.markets.find(item => item.id === marketId)!;
  const requirements = data.requirements.filter(row => row.market_id === marketId);
  const dependencies = data.dependencies.filter(row => row.market_id === marketId);
  const existingScenarios = data.scenarios.filter(row => row.market_id === marketId);
  const assetFailure = commercialAssetScenario(marketId, requirements, dependencies);
  const scenarios = assetFailure ? [assetFailure, ...existingScenarios] : existingScenarios;
  const baseline = assess(requirements, dependencies);
  const recommended = assetFailure ?? [...existingScenarios].sort((a, b) =>
    assess(requirements, dependencies, a).revised - assess(requirements, dependencies, b).revised
  )[0];
  const selected = scenarios.find(row => row.id === selectedId) ?? recommended;
  const active = scenarios.find(row => row.id === activeId);
  const activeInputs = scenarioInputs(requirements, dependencies, active);
  const result = active ? assess(activeInputs.requirements, activeInputs.dependencies, active) : baseline;
  const graphInputs = active ? activeInputs : scenarioInputs(requirements, dependencies, selected);
  const recommendedInputs = scenarioInputs(requirements, dependencies, recommended);
  const profileScenario = active ?? (isLondonFrameRateScenario(recommended) ? recommended : undefined);
  const profileInputs = active ? activeInputs : scenarioInputs(requirements, dependencies, profileScenario);
  const portfolio = data.markets.map(item => ({ market: item, baseline: assess(data.requirements.filter(row => row.market_id === item.id), []) }));

  function selectMarket(id: string) {
    setMarketId(id);
    setSelectedId(undefined);
    setActiveId(undefined);
  }

  function navigate(next: View) {
    setView(next);
    window.scrollTo(0, 0);
  }

  function activate() {
    if (!selected) return;
    const inputs = scenarioInputs(requirements, dependencies, selected);
    const readiness = assess(inputs.requirements, inputs.dependencies, selected).revised;
    const time = new Date().toISOString();
    setActiveId(selected.id);
    setRuns(previous => [{ id: previous.length + 1, marketId: market.id, market: market.name, scenarioId: selected.id, scenario: selected.title, readiness, time }, ...previous]);
  }

  function openRun(run: SessionRun) {
    setMarketId(run.marketId);
    setSelectedId(run.scenarioId);
    setActiveId(run.scenarioId);
    navigate("domino");
  }

  function openDomino(origin?: string) {
    setSelectedId(existingScenarios.find(row => row.origin_id === origin)?.id ?? recommended?.id);
    setActiveId(undefined);
    navigate("domino");
  }

  return <div className="shell">
    <header className="topbar">
      <button className="brand" aria-label="Local Lens Home" onClick={() => navigate("command")}><i className="slashes" aria-hidden="true" />LOCAL LENS</button>
      <span className="tagline">See what breaks before you commit</span>
      <nav aria-label="Workspace">{tabs.map(({ id, title, Icon }) => <button key={id} onClick={() => navigate(id)} aria-current={view === id ? "page" : undefined}><Icon size={22} aria-hidden="true" />{title}</button>)}</nav>
    </header>
    <main className="content">
      {source === "fallback" && <p className="notice" role="status">Supabase could not be read. Showing the bundled simulation.</p>}
      <div className="workspace-context">
        <div className="organization" aria-label="Selected Organization"><Building2 size={17} aria-hidden="true" /><strong>{PROPERTY}</strong><span>Demo Organization</span></div>
        {view !== "command" && <label className="market-select"><Globe2 size={17} aria-hidden="true" /><span className="eyebrow">Market</span><select aria-label="Select Market" value={marketId} onChange={event => selectMarket(event.target.value)}>{data.markets.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
      </div>
      {view === "command" && <CommandCenter market={market} portfolio={portfolio} {...recommendedInputs} baseline={baseline} recommended={recommended} runs={runs} onSelect={selectMarket} onProfile={() => navigate("profile")} onDomino={() => openDomino()} onRun={openRun} />}
      {view === "profile" && <MarketProfile key={marketId} market={market} {...profileInputs} result={result} scenario={profileScenario} runs={runs} onRun={openRun}
        onDomino={origin => openDomino(isLondonFrameRateScenario(profileScenario) && origin === profileScenario?.origin_id ? undefined : origin)} />}
      {view === "domino" && <MarketDomino market={market} {...graphInputs} scenarios={scenarios} selected={selected} active={active} baseline={baseline} result={result}
        onSelect={id => { setSelectedId(id); setActiveId(undefined); }} onActivate={activate} onReset={() => setActiveId(undefined)} onBrief={() => navigate("brief")} />}
      {view === "brief" && <ExecutiveBrief key={`${marketId}/${active?.id ?? "baseline"}`} market={market} result={result} scenario={active} requirements={activeInputs.requirements} />}
      <footer className="footer"><span><FlaskConical size={15} /> Simulated Data · {PROPERTY} is fictional</span><span>{source === "supabase" ? "Supabase Connected" : source === "fallback" ? "Supabase Unavailable" : "Local Demo Dataset"}</span></footer>
    </main>
  </div>;
}
