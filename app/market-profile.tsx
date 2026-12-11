"use client";

import { useState } from "react";
import { Activity, ChevronRight, ClipboardCheck, FileSearch, GitBranch, List, Target, Users } from "lucide-react";
import { type Assessment, type Dependency, type Market, type Requirement, type Scenario } from "../lib/simulation";
import { isLondonFrameRateScenario, londonFrameRate } from "../lib/commercial-asset-scenario";
import { ActivityRows, Badge, Decision, departmentInfo, downstreamDepths, Forward, Score, SectionTitle, type SessionRun } from "./intelligence-ui";
import { pageLabels, statusLabels, titleCaseLabel } from "../lib/display-labels";
import LennysLens from "./lennys-lens";

const tabs = [
  { id: "requirements", label: "Requirements", Icon: List },
  { id: "evidence", label: "Evidence", Icon: FileSearch },
  { id: "dependencies", label: "Dependencies", Icon: GitBranch },
  { id: "owners", label: "Owners", Icon: Users },
  { id: "activity", label: "Activity", Icon: Activity },
] as const;

type Props = {
  market: Market; requirements: Requirement[]; dependencies: Dependency[]; result: Assessment; scenario?: Scenario;
  runs: SessionRun[]; onRun: (run: SessionRun) => void; onDomino: (origin: string) => void;
};

export default function MarketProfile({ market, requirements, dependencies, result, scenario, runs, onRun, onDomino }: Props) {
  const [tab, setTab] = useState<typeof tabs[number]["id"]>("requirements");
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState(requirements[0].id);
  const groups = [...new Set(requirements.map(row => row.department))];
  const rows = requirements.filter(row => !filter || row.department === filter);
  const requirement = rows.find(row => row.id === selected) ?? rows[0] ?? requirements[0];
  const depth = downstreamDepths(dependencies, requirement.id);
  const downstream = requirements.filter(row => row.id !== requirement.id && depth.has(row.id));
  const edges = dependencies.filter(edge => edge.source_id === requirement.id || edge.target_id === requirement.id);
  const status = result.statuses.get(requirement.id) ?? requirement.status;
  const riskCount = [...result.statuses.values()].filter(value => value === "at_risk").length;
  const { Icon } = departmentInfo(requirement.department);
  const frameRateRequirement = isLondonFrameRateScenario(scenario) && requirement.id === scenario?.origin_id;

  return <>
    <section className="signal-strip" aria-label="Market Overview"><span className="strip-title"><i className="slashes" />Market Overview</span><span><b>{market.name}</b></span><span><b>{result.revised}%</b> Readiness</span><span><b>{downstream.length}</b> Dependency Exposure</span><span><b>{result.blockers.length}</b> Critical Blockers</span><span><b>{riskCount}</b> {statusLabels.at_risk}</span></section>
    <div className="screen-grid profile-grid">
      <div className="screen-stack">
        <div className={`city-banner city-${market.id}`}><h1>{pageLabels.profile}</h1><h2>{market.name}</h2><p className="eyebrow">{market.country}</p></div>
        <nav className="subnav" aria-label="Market Profile Sections">{tabs.map(({ id, label, Icon }) => <button key={id} aria-pressed={tab === id} className={tab === id ? "primary" : "secondary"} onClick={() => setTab(id)}><Icon size={17} />{label}</button>)}</nav>
        {tab === "requirements" && <section className="panel section-pad">
          <div className="panel-heading"><SectionTitle>Commercial Requirements <span>({rows.length})</span></SectionTitle>
            <select aria-label="Filter Requirements by Department" value={filter} onChange={event => setFilter(event.target.value)}><option value="">All Departments</option>{groups.map(group => <option key={group} value={group}>{titleCaseLabel(group)}</option>)}</select>
          </div>
          <div className="table-scroll" tabIndex={0} aria-label="Scrollable Commercial Requirements"><table><thead><tr><th>Requirement</th><th>Category</th><th>Status</th><th>Verification</th><th>Dependencies</th></tr></thead>
            <tbody>{rows.map(row => {
              const { name, Icon } = departmentInfo(row.department);
              return <tr key={row.id} data-selected={row.id === requirement.id}>
                <th scope="row"><button aria-pressed={row.id === requirement.id} onClick={() => setSelected(row.id)}><Icon size={19} /><span>{titleCaseLabel(row.title)}{row.critical && <><br /><span className="requirement-critical">Critical</span></>}</span><ChevronRight size={16} /></button></th>
                <td><span className="label-chip">{name}</span></td><td><Badge status={result.statuses.get(row.id) ?? row.status} /></td><td><span className="label-chip">Unverified</span></td><td>{downstreamDepths(dependencies, row.id).size - 1}</td>
              </tr>;
            })}</tbody></table></div>
        </section>}
        {tab === "evidence" && <section className="panel section-pad"><SectionTitle>Evidence</SectionTitle><p className="empty"><FileSearch size={20} /> No evidence is linked to this market. Requirements are simulated and unverified.</p></section>}
        {tab === "dependencies" && <section className="panel section-pad"><SectionTitle>Dependencies <span>— {titleCaseLabel(requirement.title)}</span></SectionTitle><ul className="detail-list">{edges.map(edge => <li key={`${edge.source_id}/${edge.target_id}`}><strong>{titleCaseLabel(requirements.find(row => row.id === edge.source_id)?.title ?? "")} → {titleCaseLabel(requirements.find(row => row.id === edge.target_id)?.title ?? "")}</strong><p>{edge.reason}</p></li>)}</ul>{!edges.length && <p className="empty">No dependency links for this requirement.</p>}</section>}
        {tab === "owners" && <section className="panel section-pad"><SectionTitle>Responsible Departments</SectionTitle><ul className="detail-list">{groups.map(group => <li key={group}><strong>{titleCaseLabel(group)}</strong><p>{requirements.filter(row => row.department === group).map(row => row.title).join(" · ")}</p></li>)}</ul></section>}
        {tab === "activity" && <section className="panel section-pad"><SectionTitle>Scenario Activity <span>— This Session</span></SectionTitle><ActivityRows runs={runs.filter(run => run.marketId === market.id)} onOpen={onRun} /></section>}
        <section className="panel profile-summary"><div><span className="eyebrow">Market Readiness</span><Score value={result.revised} /><Decision result={result} /></div><div><span className="eyebrow">Dependency Exposure</span><strong>{downstream.length}</strong><small>Downstream Requirements</small></div><div><span className="eyebrow">Key Takeaway</span><p>{requirement.consequence}</p></div></section>
      </div>
      <LennysLens className="profile-lens focus-panel" role="The Analyst" pose={status === "ready" ? "analyst" : "risk"}
        line={frameRateRequirement ? londonFrameRate.headline : status === "ready" ? "The details make the difference" : "Small detail, big consequences"}
        intro={frameRateRequirement ? londonFrameRate.insight : undefined}>
        <section className="inset requirement-inspector" key={requirement.id} aria-live="polite">
          <p className="eyebrow">Requirement Under the Lens</p>
          <div className="requirement-heading"><h3><Icon size={21} />{titleCaseLabel(requirement.title)}</h3>{requirement.critical && <span className="label-chip requirement-critical">Critical Requirement</span>}</div>
          <div className="inspector-status"><div><small>Simulated Readiness</small><Badge status={status} /></div><div>
            {frameRateRequirement ? <>
              <small>Existing US Commercial Master</small><strong>{londonFrameRate.master}</strong>
              <small>UK Broadcaster Requirement</small><strong>{londonFrameRate.requirement}</strong>
            </> : <><small>Technical Specifications</small><strong>Not Recorded</strong></>}
          </div></div>
          <p><Users size={18} /> Owner: {titleCaseLabel(requirement.department)}</p>
          <p><ClipboardCheck size={18} /> Verification: Unverified</p>
        </section>
        <section className="inset context-callout dependency-context"><GitBranch size={23} /><div><h3 className="eyebrow">Dependency Context</h3>{downstream.length ? <><p className="eyebrow">{downstream.length} Downstream Requirements</p><ul>{downstream.map(row => <li key={row.id}>{titleCaseLabel(row.title)}</li>)}</ul></> : <p>No downstream requirements are linked.</p>}<p>{requirement.consequence}</p></div></section>
        {frameRateRequirement && <p>{londonFrameRate.action}</p>}
        <Forward onClick={() => onDomino(requirement.id)}><Target size={19} /> Open Stress Test</Forward>
      </LennysLens>
    </div>
  </>;
}
