"use client";

import { useState } from "react";
import { Clipboard, GitBranch, TriangleAlert } from "lucide-react";
import type { Assessment, Market, Requirement, Scenario } from "../lib/simulation";
import { Badge, Decision, departmentInfo, PROPERTY, Rules, Score, SectionTitle, verdict } from "./intelligence-ui";
import { pageLabels, titleCaseLabel } from "../lib/display-labels";
import { isLondonFrameRateScenario, londonFrameRate } from "../lib/commercial-asset-scenario";
import LennysLens from "./lennys-lens";

type Props = {
  market: Market; result: Assessment; requirements: Requirement[]; scenario?: Scenario;
};

export default function ExecutiveBrief({ market, result, requirements, scenario }: Props) {
  const [copy, setCopy] = useState("");
  const [manualSummary, setManualSummary] = useState("");
  const origin = requirements.find(row => row.id === scenario?.origin_id);
  const other = result.affected.filter(row => row.id !== origin?.id);
  const implications = scenario ? result.affected : result.actions;
  const start = 86 - result.original * 0.65;
  const end = 86 - result.revised * 0.65;
  const frameRateScenario = isLondonFrameRateScenario(scenario);

  async function copyBrief() {
    const summary = [
      `Local Lens | ${PROPERTY} | Simulated Data`,
      `${market.name} · ${scenario ? titleCaseLabel(scenario.title) : "Baseline Assessment"}`,
      ...(frameRateScenario && scenario ? [scenario.description] : []),
      `Original Readiness: ${result.original}%`,
      `Revised Readiness: ${result.revised}% (${result.delta} percentage points)`,
      `Recommendation: ${verdict(result).label}`,
      `Affected Departments: ${result.departments.map(titleCaseLabel).join(", ") || "None under baseline"}`,
      `Critical Blockers: ${result.blockers.map(row => titleCaseLabel(row.title)).join(", ") || "None"}`,
      "Commercial Implications", ...implications.map(row => `- ${titleCaseLabel(row.department)}: ${row.consequence}`),
      "Prioritized Recommended Actions", ...result.actions.map((row, index) => `${index + 1}. ${row.action} (${titleCaseLabel(row.department)})`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      setManualSummary("");
      setCopy("Summary copied.");
    } catch {
      setManualSummary(summary);
      setCopy("Clipboard unavailable. Select and copy the summary below.");
    }
  }

  return <>
    <div className="screen-grid brief-grid">
      <div className="screen-stack">
        <div className="page-title brief-title"><div><h1>{pageLabels.brief}</h1><p>{market.name} expansion</p></div></div>
        <section className="panel executive-hero focus-panel">
          <div className={`executive-city city-${market.id}`}><h2>{market.name}</h2><p className="eyebrow">{market.country}</p></div>
          <div><span className="eyebrow">Executive Recommendation</span><Decision result={result} /></div>
          <div><span className="eyebrow">{scenario ? "Simulated Readiness" : "Baseline Readiness"}</span><Score value={result.revised} />{scenario && <strong className={result.delta < 0 ? "blocked" : ""}>{result.delta} pp</strong>}{scenario && <small className="brief-score-label">Baseline {result.original}%</small>}</div>
          <div><span className="eyebrow">Dependency Exposure</span><strong className="point-change">{other.length}</strong><small>Downstream Requirements</small></div>
        </section>
        <section className="panel section-pad brief-change">
          <div><SectionTitle>What Changed</SectionTitle><p>{scenario ? `${scenario.description} ${result.changed.length} requirements changed status across ${result.departments.length} affected departments.` : "Baseline assessment. No disruption has been activated."}</p></div>
          {origin && <div className="inset origin-card"><p className="eyebrow blocked">Originating Blocker</p><strong><TriangleAlert size={19} />{titleCaseLabel(origin.title)}</strong></div>}
        </section>
        <section className="panel section-pad"><SectionTitle>Downstream Impact <span>({result.departments.length} Affected Departments)</span></SectionTitle>
          {other.length ? <div className="brief-impacts">{Array.from(new Set(other.map(row => row.department))).map(department => {
            const rows = other.filter(row => row.department === department);
            const { name, Icon } = departmentInfo(department);
            return <article key={department}><Icon size={24} /><h3>{name}</h3><ul>{rows.map(row => <li key={row.id}><span>{titleCaseLabel(row.title)}</span><Badge status={result.statuses.get(row.id) ?? row.status} /></li>)}</ul></article>;
          })}</div> : <p className="empty"><GitBranch size={19} /> No downstream impacts in this assessment.</p>}
        </section>
        <section className="panel section-pad brief-readiness"><div><SectionTitle>Market Readiness</SectionTitle><div className="readiness-pair"><div><small>Baseline</small><Score value={result.original} /></div><div><small>{scenario ? "Simulated" : "Current Result"}</small><Score value={result.revised} className={result.delta < 0 ? "blocked" : ""} /></div></div></div>
          <svg viewBox="0 0 250 102" className={result.delta < 0 ? "blocked" : "ready"} role="img" aria-label={`Readiness Comparison, ${result.original}% baseline to ${result.revised}% assessed`}><defs><linearGradient id="readiness-fill" x2="0%" y2="100%"><stop stopColor="currentColor" stopOpacity=".35"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
            <g className={result.delta < 0 ? "blocked" : "ready"}><path d={`M21 ${start} L229 ${end} V95 H21 Z`} fill="url(#readiness-fill)" /><path className="trend-line" d={`M21 ${start} L229 ${end}`} fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="21" cy={start} r="5" fill="currentColor" stroke="white" strokeWidth="2" /><circle cx="229" cy={end} r="5" fill="currentColor" stroke="white" strokeWidth="2" /></g>
          </svg>
        </section>
        {!!implications.length && <details className="rules"><summary>Commercial Implications and Critical Blockers</summary><p>{result.blockers.map(row => titleCaseLabel(row.title)).join(" · ") || "No critical blockers."}</p><ul className="detail-list">{implications.map(row => <li key={row.id}><strong>{titleCaseLabel(row.department)} · {titleCaseLabel(row.title)}</strong><p>{row.consequence}</p></li>)}</ul></details>}
      </div>
      <LennysLens className="brief-lens focus-panel" role="The Advisor" pose="advisor"
        line={frameRateScenario ? londonFrameRate.headline : "Here’s the play"}
        intro={<><Decision result={result} />{frameRateScenario && <p>{londonFrameRate.insight}</p>}<p>{result.actions[0]?.action ?? "Confirm owners and keep monitoring requirements."}</p></>}>
        <ol className="priority-list">{result.actions.map(row => {
          const priority = result.blockers.includes(row) ? 0 : result.statuses.get(row.id) === "blocked" ? 1 : 2;
          return <li key={row.id}><b className={`priority p${priority}`}>P{priority}</b><div><strong>{row.action}</strong><p>{titleCaseLabel(row.department)} · {titleCaseLabel(row.title)}</p></div></li>;
        })}</ol>
        <button className="primary copy-brief" onClick={copyBrief}><Clipboard size={21} /> Copy Executive Recommendations</button>
        <p className="copy-status" role="status">{copy}</p>
        {manualSummary && <textarea className="manual-summary" aria-label="Plain Text Summary" readOnly value={manualSummary} onFocus={event => event.currentTarget.select()} />}
      </LennysLens>
    </div>
    <Rules />
  </>;
}
