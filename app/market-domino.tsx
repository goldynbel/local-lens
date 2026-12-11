import { ArrowRight, GitBranch, Info, Play, RotateCcw, TriangleAlert } from "lucide-react";
import { type Assessment, type Dependency, type Market, type Requirement, type Scenario } from "../lib/simulation";
import DependencyGraph from "./dependency-graph";
import { Badge, Decision, departmentInfo, Forward, Rules, Score, verdict } from "./intelligence-ui";
import { pageLabels, statusLabels, titleCaseLabel } from "../lib/display-labels";
import { isCommercialAssetFailure, isLondonFrameRateScenario, londonFrameRate } from "../lib/commercial-asset-scenario";
import LennysLens from "./lennys-lens";

type Props = {
  market: Market; requirements: Requirement[]; dependencies: Dependency[]; scenarios: Scenario[];
  selected?: Scenario; active?: Scenario; baseline: Assessment; result: Assessment;
  onSelect: (id: string) => void; onActivate: () => void; onReset: () => void; onBrief: () => void;
};

export default function MarketDomino({ market, requirements, dependencies, scenarios, selected, active, baseline, result, onSelect, onActivate, onReset, onBrief }: Props) {
  const [origin, ...other] = active ? [
    result.affected.find(row => row.id === active.origin_id),
    ...result.affected.filter(row => row.id !== active.origin_id),
  ] : [];
  const baselineTone = verdict(baseline).tone;
  const activeTone = verdict(result).tone;
  const atRisk = other.filter(row => result.statuses.get(row.id) === "at_risk").length;
  const blocked = other.filter(row => result.statuses.get(row.id) === "blocked").length;
  const frameRateScenario = isLondonFrameRateScenario(active ?? selected);
  const scenarioNote = origin ?
    frameRateScenario ? `${active?.description} ${origin.action}` :
      isCommercialAssetFailure(active) ?
      `The feed remains certified, but commercial asset delivery is blocked. ${result.departments.length} departments are affected. ${origin.action}` :
      `${origin.title} is blocked by this simulated disruption. ${result.departments.length} departments are affected.` :
    selected?.description ?? "Choose a scenario to start.";

  return <>
    <div className="page-title"><div><p className="eyebrow"><i className="slashes" /> Signature Intelligence Engine</p><h1>{pageLabels.domino}</h1></div><p>Stress-test a commercial change and see the downstream impact across {market.name}.</p></div>
    <div className="screen-grid domino-grid">
      <section className="panel domino-board">
        <div className="scenario-toolbar">
          <label><span className="eyebrow">Scenario</span><select aria-label="Choose a Disruption" value={selected?.id ?? ""} onChange={event => onSelect(event.target.value)} disabled={!scenarios.length}>
            {!scenarios.length && <option value="">No Scenarios Available</option>}{scenarios.map(row => <option key={row.id} value={row.id}>{titleCaseLabel(row.title)}</option>)}
          </select></label>
          <span className="graph-legend"><i className="ready" /> {statusLabels.ready} <i className="at_risk" /> {statusLabels.at_risk} <i className="blocked" /> {statusLabels.blocked} <GitBranch size={14} /> Dependency</span>
        </div>
        <DependencyGraph key={`${market.id}/${active?.id ?? selected?.id ?? "baseline"}/${Boolean(active)}`} requirements={requirements} dependencies={dependencies} scenario={active ?? selected} result={result} />
        <div className="compare-panel" aria-live="polite">
          <div><span className="eyebrow">Baseline</span><Score value={baseline.original} className={baselineTone} /><Decision result={baseline} /></div>
          <ArrowRight className="compare-arrow" size={27} />
          <div><span className="eyebrow">Simulated Readiness</span>{active ? <Score value={result.revised} fromValue={baseline.original} className={activeTone} /> : <strong className="readiness-score idle-score">—</strong>}{!active && <small>Awaiting Activation</small>}</div>
          <div><span className="eyebrow">Change</span><strong className="point-change">{active ? `${result.delta} pp` : "—"}</strong></div>
          <div><span className="eyebrow">Recommendation</span><Decision result={result} /></div>
        </div>
      </section>
      <LennysLens className="focus-panel domino-lens" role="The Strategist" pose={active && result.blockers.length ? "risk" : "strategist"}
        line={londonFrameRate.headline} intro={frameRateScenario ? londonFrameRate.insight : undefined}>
        <div className="stress-controls">
          <button className={active ? "secondary" : "primary"} onClick={onReset} disabled={!active}><RotateCcw size={17} /> Baseline</button>
          <button className="primary" onClick={onActivate} disabled={!selected || active?.id === selected.id}><Play size={17} /> Activate Stress Test</button>
        </div>
        <div className={`scenario-note ${active ? `scenario-active ${activeTone}` : ""}`} aria-live="polite">
          {active ? <TriangleAlert size={23} /> : <Info size={22} />}<div><strong>{active ? "Simulation Results" : "Scenario Preview"}</strong><p>{scenarioNote}</p></div>
        </div>
        <h3 className="eyebrow">Key Impacts</h3>
        {other.length ? <ul className="impact-list">{other.map(row => {
          const { name, Icon } = departmentInfo(row.department);
          return <li key={row.id}><Icon size={18} /><div><strong>{name}</strong><small>{titleCaseLabel(row.title)}</small></div><Badge status={result.statuses.get(row.id) ?? row.status} /></li>;
        })}</ul> : <p className="empty">Activate the selected stress test to reveal downstream impacts.</p>}
        <Forward onClick={onBrief}>View Executive Brief</Forward>
      </LennysLens>
    </div>
    <div className="signal-strip dependency-strip"><span className="strip-title"><Info size={20} /> Dependency Insights</span><span><b>{origin ? 1 : 0}</b> Originating Changes</span><span><b>{other.length}</b> Downstream Impacts</span><span><b>{atRisk}</b> {statusLabels.at_risk}</span><span><b>{blocked}</b> {statusLabels.blocked}</span></div>
    <Rules />
  </>;
}
