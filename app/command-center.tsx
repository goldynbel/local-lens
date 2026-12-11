import { Activity, CheckCircle2, GitBranch, Network, Play, TriangleAlert } from "lucide-react";
import { assess, type Assessment, type Dependency, type Market, type Requirement, type Scenario } from "../lib/simulation";
import { ActivityRows, Decision, departmentInfo, departments, downstreamDepths, Forward, Score, SectionTitle, verdict, type SessionRun } from "./intelligence-ui";
import { pageLabels, recommendationLabels, titleCaseLabel } from "../lib/display-labels";
import { isCommercialAssetFailure, isLondonFrameRateScenario, londonFrameRate } from "../lib/commercial-asset-scenario";
import LennysLens from "./lennys-lens";

type MarketView = { market: Market; baseline: Assessment };
type Props = {
  market: Market; portfolio: MarketView[]; requirements: Requirement[]; dependencies: Dependency[]; baseline: Assessment;
  recommended?: Scenario; runs: SessionRun[]; onSelect: (id: string) => void;
  onProfile: () => void; onDomino: () => void; onRun: (run: SessionRun) => void;
};

export default function CommandCenter({ market, portfolio, requirements, dependencies, baseline, recommended, runs, onSelect, onProfile, onDomino, onRun }: Props) {
  const ready = portfolio.filter(item => verdict(item.baseline).tone === "ready").length;
  const conditional = portfolio.filter(item => verdict(item.baseline).tone === "at_risk").length;
  const noGo = portfolio.length - ready - conditional;
  const average = Math.round(portfolio.reduce((sum, item) => sum + item.baseline.original, 0) / portfolio.length);
  const riskCount = requirements.filter(row => row.status === "at_risk").length;
  const exposure = recommended ? downstreamDepths(dependencies, recommended.origin_id).size - 1 : 0;
  const origin = requirements.find(row => row.id === recommended?.origin_id);
  const frameRateScenario = isLondonFrameRateScenario(recommended);
  const direct = dependencies.filter(edge => edge.source_id === origin?.id).flatMap(edge => {
    const row = requirements.find(item => item.id === edge.target_id);
    return row ? [row] : [];
  });

  return <>
    <section className="signal-strip" aria-label="Portfolio Overview">
      <span className="strip-title"><i className="slashes" aria-hidden="true" />Market Intelligence <small>Expansion Overview</small></span>
      <span><b>{portfolio.length}</b> Markets</span><span><b>{average}%</b> Portfolio Readiness</span>
      <span><CheckCircle2 className="ready" /><b>{ready}</b> {recommendationLabels.ready}</span>
      <span><TriangleAlert className="at_risk" /><b>{conditional}</b> {recommendationLabels.at_risk}</span>
      {noGo > 0 && <span><TriangleAlert className="blocked" /><b>{noGo}</b> {recommendationLabels.blocked}</span>}
    </section>
    <div className="page-title"><h1>{pageLabels.command}</h1><p>International Expansion Overview</p></div>
    <div className="screen-grid command-grid">
      <div className="screen-stack">
        <article className={`panel market-feature city-${market.id} focus-panel`}>
          <div className="market-feature-body">
            <div><span className="cap-badge">Selected Market</span><h2>{market.name}</h2><p className="eyebrow">{market.country}</p></div>
            <div className="market-score"><Score value={baseline.original} /><span className="eyebrow">Market Readiness</span></div>
            <Decision result={baseline} />
          </div>
          <div className="market-stats">
            <span><CheckCircle2 className={baseline.blockers.length ? "blocked" : "ready"} /><span><b>{baseline.blockers.length}</b> Critical Blockers</span></span>
            <span><TriangleAlert className="at_risk" /><span><b>{riskCount}</b> At-Risk Items</span></span>
            <span><GitBranch /><span><b>{exposure}</b> Downstream Requirements</span></span>
            <button className="secondary" onClick={onProfile}>View Profile</button>
          </div>
        </article>
        <div className="market-options" aria-label="Switch Market">{portfolio.filter(item => item.market.id !== market.id).map(item =>
          <button className={`panel market-option city-${item.market.id}`} key={item.market.id} onClick={() => onSelect(item.market.id)}>
            <span><strong>{item.market.name}</strong><small className="eyebrow">{item.market.country}</small></span>
            <span><b>{item.baseline.original}%</b><Decision result={item.baseline} /></span>
          </button>
        )}</div>
        <section className="panel domino-promo">
          <div><p className="eyebrow"><i className="slashes" aria-hidden="true" /> Signature Intelligence Engine</p><h2>{pageLabels.domino}</h2><p>Stress-test a commercial decision and follow the downstream impact.</p></div>
          <div className="promo-links" aria-label="Direct Dependencies">{origin && <><strong><Network size={17} /> {titleCaseLabel(origin.title)}</strong><ul>{direct.map(row => <li key={row.id}>{departmentInfo(row.department).name}</li>)}</ul></>}</div>
          <Forward onClick={onDomino}>Launch Market Domino</Forward>
        </section>
      </div>
      <div className="screen-stack">
        <LennysLens className="command-lens" pose="scout" role="The Scout" line={frameRateScenario ? londonFrameRate.headline : "Looking good isn’t the same as being ready"}
          intro={frameRateScenario ? londonFrameRate.insight : isCommercialAssetFailure(recommended) ?
            `${market.name} is at ${baseline.original}% readiness. Even with a certified feed, missing sponsor graphics and promotional clips can put marketing, partner commitments, and event revenue at risk.` :
            origin ? `${market.name} is at ${baseline.original}% readiness. ${titleCaseLabel(origin.title)} reaches ${exposure} downstream requirements.` : market.note}>
          {recommended && <button className="lens-cta" onClick={onDomino}><Play size={18} /><span><small className="eyebrow">Recommended Stress Test</small><strong>{titleCaseLabel(recommended.title)}</strong></span></button>}
        </LennysLens>
        <section className="panel section-pad"><SectionTitle>Commercial Readiness <span>— {market.name}</span></SectionTitle>
          <div className="department-grid">{Object.entries(departments).map(([key, { name, Icon }]) => {
            const rows = requirements.filter(row => row.department === key);
            const value = rows.length ? assess(rows, []).original : undefined;
            return <div key={key}><Icon size={22} aria-hidden="true" /><span><strong>{value === undefined ? "—" : `${value}%`}</strong><small>{name}</small></span>
              {value !== undefined && <meter min={0} max={100} value={value} aria-label={`${name} Baseline Readiness`} data-tone={value >= 85 ? "ready" : value >= 65 ? "at_risk" : "blocked"} />}</div>;
          })}</div>
        </section>
        <section className="panel section-pad"><SectionTitle>Recent Scenario Activity</SectionTitle><ActivityRows runs={runs.slice(0, 3)} onOpen={onRun} /></section>
      </div>
    </div>
  </>;
}
