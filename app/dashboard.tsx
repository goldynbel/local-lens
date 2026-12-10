"use client";

import { useState } from "react";
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, AudioLines, BarChart3, ChevronDown, CircleHelp, Clipboard, FlaskConical, Globe2, House, Layers3, Network, Radio, RotateCcw, ShieldAlert, Sparkles, Target, Users } from "lucide-react";
import DependencyGraph from "./dependency-graph";
import { assess, statusLabel, type Assessment, type Dataset, type Requirement, type Scenario, type Status } from "../lib/simulation";

const tabs = [
  { id: "command", title: "Command Center", Icon: House },
  { id: "profile", title: "Market Profile", Icon: Globe2 },
  { id: "domino", title: "Market Domino", Icon: Network },
  { id: "brief", title: "Executive Brief", Icon: Layers3 },
] as const;
type View = typeof tabs[number]["id"];

function Badge({ status }: { status: Status }) {
  return <span className={`status ${status}`}><i />{statusLabel[status]}</span>;
}

function Lenny({ result, scenario }: { result: Assessment; scenario?: Scenario }) {
  const priority = result.actions[0];
  const downstream = [...result.activeEdges].sort((a, b) =>
    Number(b.source_id === scenario?.origin_id) - Number(a.source_id === scenario?.origin_id) ||
    Number(b.impact === "blocked") - Number(a.impact === "blocked")
  )[0];
  return <aside className="panel lenny">
    <div className="lenny-heading"><div className="lenny-face" aria-hidden="true"><i /><i /><b /></div><div><h2>Lenny</h2><p>Intelligence companion</p></div><Sparkles size={16} /></div>
    <p>{downstream ? downstream.reason : priority ? `${priority.title} needs attention. ${priority.consequence}` : "Every requirement is ready. Monitor dependencies as commitments become binding."}</p>
    {priority && <div className="lenny-action"><strong>Next move</strong><p>{priority.action}</p></div>}
  </aside>;
}

function Rules() {
  return <details className="rules"><summary><CircleHelp size={16} /> How readiness is calculated</summary>
    <p>Each requirement contributes its weight multiplied by a status credit. Ready earns 100%, at risk earns 50%, and blocked earns 0%. The score is rounded after dividing earned credit by total weight.</p>
    <p>A scenario blocks its origin. A blocked shock applies the severity on each outgoing link. An at-risk shock relays at-risk status. The strongest scenario impact wins, and a requirement keeps its baseline status if it is already worse. Each requirement counts once.</p>
    <p>A critical blocker holds the launch. Otherwise, scores below 65 defer commitment, scores from 65 to 84 proceed with conditions, and scores of 85 or higher proceed with monitoring.</p>
  </details>;
}

function ActionList({ items }: { items: Requirement[] }) {
  return items.length ? <ol className="actions">{items.map(row => <li key={row.id}><span><strong>{row.action}</strong><small>{row.department} · {row.title}</small></span></li>)}</ol> : <p>Maintain launch monitoring and confirm owners before committing.</p>;
}

export default function Dashboard({ data, source }: { data: Dataset; source: "supabase" | "demo" | "fallback" }) {
  const [view, setView] = useState<View>("command");
  const [marketId, setMarketId] = useState(data.markets[0].id);
  const [scenarioId, setScenarioId] = useState<string>();
  const [copy, setCopy] = useState("");
  const [manualSummary, setManualSummary] = useState("");
  const market = data.markets.find(item => item.id === marketId)!;
  const requirements = data.requirements.filter(row => row.market_id === marketId);
  const dependencies = data.dependencies.filter(row => row.market_id === marketId);
  const scenarios = data.scenarios.filter(row => row.market_id === marketId);
  const scenario = scenarios.find(row => row.id === scenarioId);
  const result = assess(requirements, dependencies, scenario);
  const baseline = assess(requirements, dependencies);
  const selectMarket = (id: string) => { setMarketId(id); setScenarioId(undefined); setCopy(""); setManualSummary(""); };
  const navigate = (next: View) => { setView(next); setCopy(""); setManualSummary(""); window.scrollTo({ top: 0, behavior: "instant" }); };
  const focusMarkets = () => document.getElementById("markets")?.scrollIntoView({ behavior: "smooth" });

  const copyBrief = async () => {
    const implications = scenario ? result.affected : result.actions;
    const summary = [
      `LOCAL LENS | IRON ATLAS FIGHT LEAGUE | SIMULATED DATA`,
      `${market.name} · ${scenario?.title ?? "Baseline assessment"}`,
      `Original readiness: ${result.original}%`,
      `Revised readiness: ${result.revised}% (${result.delta} percentage points)`,
      `Recommendation: ${result.recommendation}`,
      `Affected departments: ${result.departments.join(", ") || "None under baseline"}`,
      `Critical blockers: ${result.blockers.map(row => row.title).join(", ") || "None"}`,
      "Commercial implications",
      ...implications.map(row => `- ${row.department}: ${row.consequence}`),
      "Prioritized recommended actions",
      ...result.actions.map((row, index) => `${index + 1}. ${row.action} (${row.department})`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setManualSummary("");
      setCopy("Summary copied.");
    } catch {
      setManualSummary(summary);
      setCopy("Clipboard unavailable. Select and copy the summary below.");
    }
  };

  return <div className="shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => navigate("command")} aria-label="Local Lens home"><span className="logo"><Target size={24} /></span><span>LOCAL<span className="brand-accent">LENS</span></span></button>
      <div className="workspace"><span className="workspace-icon"><Activity size={17} /></span><div><strong>Iron Atlas</strong><small>Fight League</small></div></div>
      <nav aria-label="Workspace">{tabs.map(({ id, title, Icon }) => <button key={id} onClick={() => navigate(id)} aria-current={view === id ? "page" : undefined} className={view === id ? "current" : ""}><Icon size={18} /><span>{title}</span></button>)}</nav>
      <div className="side-foot"><div><i />{source === "supabase" ? "Supabase connected" : source === "fallback" ? "Supabase unavailable" : "Local demo dataset"}</div><small>International expansion workspace</small></div>
    </aside>
    <div className="workspace-main">
      <header className="topbar"><div className="breadcrumb"><Globe2 size={17} /> <span>Expansion strategy</span><span className="slash">/</span><strong>{tabs.find(tab => tab.id === view)?.title}</strong></div><span className="sim-label"><FlaskConical size={14} /> Simulated data</span></header>
      <main className="content">
        {source === "fallback" && <p className="notice" role="status">Supabase could not be read. Showing the bundled simulation.</p>}
        {view === "command" ? <>
          <section className="hero">
            <div className="hero-orbits" aria-hidden="true"><i /><i /><i /><i /><b /><em /><span /></div>
            <div className="hero-copy"><span className="eyebrow"><i /> GLOBAL EXPANSION · IRON ATLAS FIGHT LEAGUE</span>
              <h1>See what breaks<br />before you <em>commit.</em></h1>
              <p>Assess market readiness and stress-test the decisions that could put an international launch at risk.</p>
              <div className="hero-actions"><button className="primary" onClick={() => navigate("domino")}><Network size={17} /> Open Market Domino <ArrowRight size={16} /></button><button className="secondary" onClick={focusMarkets}>Explore markets <ArrowDownRight size={16} /></button></div>
            </div>
          </section>
          <section className="markets" id="markets">
            <div className="section-head"><div><h2>Expansion markets</h2><p>Compare baseline readiness and investigate the risks behind each score.</p></div><span className="count"><Globe2 size={15} /> {data.markets.length} markets</span></div>
            <div className="market-grid">{data.markets.map(item => {
              const score = assess(data.requirements.filter(row => row.market_id === item.id), []);
              return <article className="market-card" key={item.id}>
                <div className={`market-photo city-${item.id}`}><span className="city-code">{item.code}</span><div><h3>{item.name}</h3><p>{item.country}</p></div></div>
                <div className="market-body"><div className="score-line"><span>Market readiness</span><strong>{score.original}<small>%</small></strong></div>
                  <div className="meter" role="meter" aria-label={`${item.name} readiness`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={score.original}><span style={{ width: `${score.original}%` }} /></div>
                  <p className="market-risk">{score.actions[0]?.title ? <><ShieldAlert size={15} /> {score.actions[0].title}</> : "All requirements ready"}</p>
                  <p className="market-action">{score.actions[0]?.action ?? "Maintain launch monitoring."}</p>
                  <button className="market-link" onClick={() => { selectMarket(item.id); navigate("profile"); }}>View market profile <ArrowUpRight size={16} /></button>
                </div>
              </article>;
            })}</div>
          </section>
          <div className="bottom-grid">
            <section className="panel feature"><span className="feature-icon"><Network size={25} /></span><div><h2>Market Domino</h2><p>See how one disruption changes the launch plan across departments.</p><button className="text-button" onClick={() => navigate("domino")}>Run a scenario <ArrowRight size={16} /></button></div></section>
            <Lenny result={baseline} />
          </div>
        </> : <>
          <div className="view-head"><div><span className="eyebrow">{market.country} · IRON ATLAS FIGHT LEAGUE</span><h1>{tabs.find(tab => tab.id === view)?.title}</h1>
            <p>{view === "profile" ? market.note : view === "domino" ? "Stress-test the dependencies behind your launch decision." : "Turn the assessment into a launch decision and an action plan."}</p></div>
            <label className="market-select"><Globe2 size={17} /><select aria-label="Select market" value={marketId} onChange={event => selectMarket(event.target.value)}>{data.markets.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><ChevronDown size={15} /></label>
          </div>
          {view === "profile" && <>
            <div className="metric-grid"><Metric label="Market readiness" value={`${result.revised}%`} detail={scenario?.title ?? "Baseline assessment"} Icon={BarChart3} /><Metric label="Critical blockers" value={result.blockers.length} detail="Blocked launch requirements" Icon={ShieldAlert} /><Metric label="Recommendation" value={result.recommendation} detail={market.name} Icon={Target} /></div>
            <section className="panel requirements"><div className="panel-head"><div><h2>Commercial requirements</h2><p>{requirements.length} requirements across {new Set(requirements.map(row => row.department)).size} functions</p></div><button className="secondary" onClick={() => navigate("domino")}>Simulate disruption <ArrowRight size={16} /></button></div>
              <div className="table-scroll"><table><thead><tr><th>Requirement</th><th>Department</th><th>Status</th><th>Potential consequence</th></tr></thead><tbody>{requirements.map(row => <tr key={row.id}><th scope="row">{row.title}{row.critical && <small>Critical · Weight {row.weight}</small>}</th><td>{row.department}</td><td><Badge status={result.statuses.get(row.id)!} /></td><td>{row.consequence}</td></tr>)}</tbody></table></div>
            </section>
            <div className="bottom-grid"><section className="panel padded"><h2>Recommended actions</h2><ActionList items={result.actions.slice(0, 3)} /></section><Lenny result={result} scenario={scenario} /></div><Rules />
          </>}
          {view === "domino" && <>
            <section className="panel scenario-panel"><div className="panel-head"><div><h2>Choose a disruption</h2><p>{scenario ? scenario.description : "Select a scenario to run the simulation."}</p></div><button className="secondary" disabled={!scenario} onClick={() => setScenarioId(undefined)}><RotateCcw size={15} /> Reset</button></div>
              <div className="scenario-grid">{scenarios.map(item => {
                const Icon = item.id === "broadcast" ? AudioLines : item.id === "distribution" ? Radio : Users;
                return <button key={item.id} className={item.id === scenarioId ? "active" : ""} aria-pressed={item.id === scenarioId} onClick={() => setScenarioId(item.id)}><Icon size={20} /><span>{item.title}</span></button>;
              })}</div>
            </section>
            <div className="metric-grid" aria-live="polite"><Metric label="Market readiness" value={`${result.revised}%`} detail={scenario ? `${result.original}% baseline · ${result.delta} pts` : "Baseline assessment"} Icon={BarChart3} /><Metric label="Departments affected" value={result.departments.length} detail={scenario ? `${result.changed.length} status changes` : "No disruption selected"} Icon={Users} /><Metric label="Critical blockers" value={result.blockers.length} detail={result.recommendation} Icon={ShieldAlert} /></div>
            <DependencyGraph key={`${marketId}/${scenarioId ?? "baseline"}`} requirements={requirements} dependencies={dependencies} scenario={scenario} result={result} />
            <div className="bottom-grid"><section className="panel padded"><h2>Commercial impact</h2><p>{result.departments.length ? result.departments.join(" · ") : "No departments affected by a scenario."}</p><h3>Critical blockers</h3><p>{result.blockers.map(row => row.title).join(" · ") || "No critical blockers."}</p><button className="primary" onClick={() => navigate("brief")}>View executive brief <ArrowRight size={16} /></button></section><Lenny result={result} scenario={scenario} /></div><Rules />
          </>}
          {view === "brief" && <>
            <div className="metric-grid"><Metric label="Original readiness" value={`${result.original}%`} detail="Baseline assessment" Icon={BarChart3} /><Metric label="Revised readiness" value={`${result.revised}%`} detail={`${result.delta} percentage points`} Icon={Activity} /><Metric label="Recommendation" value={result.recommendation} detail={`${result.blockers.length} critical blockers`} Icon={Target} /></div>
            <section className="panel brief"><div className="panel-head"><div><span className="eyebrow">SIMULATED LAUNCH ASSESSMENT</span><h2>{market.name} · {scenario?.title ?? "Baseline assessment"}</h2></div><button className="primary" onClick={copyBrief}><Clipboard size={16} /> Copy summary</button></div>
              <div className="brief-content"><p role="status">{copy}</p>
                {manualSummary && <textarea className="manual-summary" aria-label="Plain text summary" readOnly value={manualSummary} onFocus={event => event.currentTarget.select()} />}
                <h3>Affected departments</h3><p>{result.departments.join(" · ") || "No disruption applied."}</p>
                <h3>Critical blockers</h3><p>{result.blockers.map(row => row.title).join(" · ") || "No critical blockers."}</p>
                <h3>Commercial implications</h3><ul>{(scenario ? result.affected : result.actions).map(row => <li key={row.id}><strong>{row.department} · {statusLabel[result.statuses.get(row.id)!]}</strong> {row.consequence}</li>)}</ul>
                <h3>Prioritized recommended actions</h3><ActionList items={result.actions} />
              </div>
            </section><Rules />
          </>}
        </>}
        <footer className="footer"><span>LOCAL LENS</span><span>Fictional organization and simulated market intelligence</span></footer>
      </main>
    </div>
  </div>;
}

function Metric({ label, value, detail, Icon }: { label: string; value: string | number; detail: string; Icon: typeof Activity }) {
  return <div className="panel metric"><div>{label}<Icon size={18} /></div><strong>{value}</strong><small>{detail}</small></div>;
}
