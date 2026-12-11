"use client";

import { useState } from "react";
import { Radio, ScanEye } from "lucide-react";
import type { Assessment, Dependency, Requirement, Scenario } from "../lib/simulation";
import { statusLabels, titleCaseLabel } from "../lib/display-labels";
import { departmentInfo } from "./intelligence-ui";

type Props = { requirements: Requirement[]; dependencies: Dependency[]; scenario?: Scenario; result: Assessment };

export default function DependencyGraph({ requirements, dependencies, scenario, result }: Props) {
  const [selected, setSelected] = useState<string>();
  const [fullMap, setFullMap] = useState(false);
  const origin = scenario?.origin_id;
  const columns: Requirement[][] = [];
  const depths = new Map<string, number>();
  const roots = origin ? [origin] : requirements.filter(row => !dependencies.some(edge => edge.target_id === row.id)).map(row => row.id);
  const queue = [...roots];
  roots.forEach(id => depths.set(id, 0));
  for (let index = 0; index < queue.length; index++) {
    const id = queue[index];
    for (const edge of dependencies) {
      if (edge.source_id !== id || depths.has(edge.target_id)) continue;
      depths.set(edge.target_id, depths.get(id)! + 1);
      queue.push(edge.target_id);
    }
  }
  const remainingDepth = Math.max(0, ...depths.values()) + 1;
  const visible = origin && !fullMap ? requirements.filter(row => depths.has(row.id)) : requirements;
  visible.forEach(row => {
    const depth = depths.get(row.id) ?? remainingDepth;
    (columns[depth] ??= []).push(row);
  });
  const nodeWidth = 175;
  const nodeHeight = 70;
  const stepX = 208;
  const stepY = 87;
  const height = Math.max(278, ...columns.map(column => column.length * stepY + 21));
  const width = Math.max(610, columns.length * stepX + 4);
  const points = new Map(columns.flatMap((column, x) => column.map((row, y) => [
    row.id, { x: 20 + x * stepX, y: (height - (column.length - 1) * stepY - nodeHeight) / 2 + y * stepY },
  ] as const)));
  const stepDelay = Math.min(165, 900 / remainingDepth);
  const selectedRow = requirements.find(row => row.id === (selected ?? origin));
  const related = selectedRow ? dependencies.filter(edge => edge.source_id === selectedRow.id || edge.target_id === selectedRow.id) : [];

  return <section className="graph-panel" aria-label="Dependency Map">
    <div className="graph-scroll" tabIndex={0} aria-label="Scrollable Dependency Map">
      <div className="graph-canvas" style={{ aspectRatio: `${width} / ${height}` }}>
        <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <defs>{["muted", "hit"].map(kind => <marker key={kind} id={`arrow-${kind}`} markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" refX="10" refY="5" orient="auto"><path d="M 0 0 L 10 5 L 0 10 Z" fill={kind === "hit" ? "#8ebaff" : "#809fca"} /></marker>)}</defs>
          {dependencies.map(edge => {
            const a = points.get(edge.source_id);
            const b = points.get(edge.target_id);
            if (!a || !b) return null;
            const forward = b.x > a.x;
            const start = forward ? a.x + nodeWidth : a.x + nodeWidth / 2;
            const end = forward ? b.x : b.x + nodeWidth / 2;
            const ay = forward ? a.y + nodeHeight / 2 : a.y + nodeHeight;
            const by = forward ? b.y + nodeHeight / 2 : b.y;
            const bend = forward ? (start + end) / 2 : Math.max(a.x, b.x) + nodeWidth + 22;
            const active = result.activeEdges.has(edge);
            const path = `M ${start} ${ay} C ${bend} ${ay}, ${bend} ${by}, ${end} ${by}`;
            return <g key={`${edge.source_id}/${edge.target_id}`}>
              <path d={path} fill="none" stroke="#809fca" strokeWidth={1.75} markerEnd="url(#arrow-muted)" />
              {active && <path className="edge-propagating" style={{ animationDelay: `${(depths.get(edge.source_id) ?? 0) * stepDelay}ms` }} d={path} pathLength={1} fill="none" stroke="#8ebaff" strokeWidth={2.75} markerEnd="url(#arrow-hit)" />}
            </g>;
          })}
        </svg>
        {visible.map(row => {
          const point = points.get(row.id)!;
          const status = result.statuses.get(row.id) ?? row.status;
          const { Icon } = departmentInfo(row.department);
          const changed = result.changed.some(item => item.id === row.id);
          return <button key={row.id} className={`graph-node ${status} ${row.id === origin ? "origin" : ""} ${selectedRow?.id === row.id ? "selected" : ""} ${changed ? "node-propagating" : ""}`} style={{ left: `${point.x / width * 100}%`, top: `${point.y / height * 100}%`, width: `${nodeWidth / width * 100}%`, height: `${nodeHeight / height * 100}%`, animationDelay: `${(depths.get(row.id) ?? 0) * stepDelay}ms` }} onClick={() => setSelected(row.id)} aria-pressed={selectedRow?.id === row.id}>
            <span>{row.id === origin ? <Radio size={12} /> : <Icon size={12} />}{row.id === origin ? (changed ? "Origin · " : "Trigger · ") : ""}{statusLabels[status]}</span>
            <strong>{titleCaseLabel(row.title)}</strong>
          </button>;
        })}
      </div>
    </div>
    <div className="graph-tools"><span><ScanEye size={16} /> Select a node to inspect its dependencies.</span>{origin && <button className="text-link" onClick={() => { setFullMap(!fullMap); setSelected(undefined); }}>{fullMap ? "Show Scenario Path" : "View Full Impact Map"}</button>}</div>
    {selectedRow && <details className="node-details" open={Boolean(selected)} key={selectedRow.id}>
      <summary>{titleCaseLabel(selectedRow.title)} <small>{titleCaseLabel(selectedRow.department)}</small></summary>
      <p>{selectedRow.consequence}</p>
      <ul>{related.map(edge => <li key={`${edge.source_id}/${edge.target_id}`}><strong>{titleCaseLabel(requirements.find(row => row.id === edge.source_id)?.title ?? "")} → {titleCaseLabel(requirements.find(row => row.id === edge.target_id)?.title ?? "")}</strong><br />{edge.reason}</li>)}</ul>
    </details>}
  </section>;
}
