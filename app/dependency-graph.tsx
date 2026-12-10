"use client";

import { useState } from "react";
import { Radio, ScanEye, SquareStack } from "lucide-react";
import { statusLabel, type Assessment, type Dependency, type Requirement, type Scenario } from "../lib/simulation";

type Props = { requirements: Requirement[]; dependencies: Dependency[]; scenario?: Scenario; result: Assessment };

export default function DependencyGraph({ requirements, dependencies, scenario, result }: Props) {
  const [selected, setSelected] = useState<string>();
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
  requirements.forEach(row => {
    const depth = depths.get(row.id) ?? remainingDepth;
    (columns[depth] ??= []).push(row);
  });
  const nodeWidth = 162;
  const nodeHeight = 70;
  const stepX = 208;
  const stepY = 87;
  const height = Math.max(300, ...columns.map(column => column.length * stepY + 34));
  const width = Math.max(650, columns.length * stepX + 10);
  const points = new Map(columns.flatMap((column, x) => column.map((row, y) => [
    row.id, { x: 20 + x * stepX, y: (height - (column.length - 1) * stepY - nodeHeight) / 2 + y * stepY },
  ] as const)));
  const selectedRow = requirements.find(row => row.id === (selected ?? origin));
  const related = selectedRow ? dependencies.filter(edge => edge.source_id === selectedRow.id || edge.target_id === selectedRow.id) : [];

  return <section className="panel graph-panel">
    <div className="panel-head"><div><h2>Dependency map</h2><p>Select a requirement to see what it affects.</p></div><SquareStack size={19} /></div>
    <div className="graph-scroll" tabIndex={0} aria-label="Scrollable dependency map">
      <div className="graph-canvas" style={{ width, height }}>
        <svg aria-hidden="true" width={width} height={height}>
          <defs>{["muted", "hit"].map(kind => <marker key={kind} id={`arrow-${kind}`} markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M 1 1 L 8 4.5 L 1 8" fill="none" stroke={kind === "hit" ? "#7992ff" : "#53617b"} /></marker>)}</defs>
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
            return <path key={`${edge.source_id}/${edge.target_id}`} d={`M ${start} ${ay} C ${bend} ${ay}, ${bend} ${by}, ${end} ${by}`} fill="none" stroke={active ? "#7992ff" : "#53617b"} strokeOpacity={active ? 1 : 0.62} strokeWidth={active ? 2 : 1.25} markerEnd={active ? "url(#arrow-hit)" : "url(#arrow-muted)"} />;
          })}
        </svg>
        {requirements.map(row => {
          const point = points.get(row.id)!;
          const status = result.statuses.get(row.id) ?? row.status;
          return <button key={row.id} className={`graph-node ${status} ${selectedRow?.id === row.id ? "selected" : ""}`} style={{ left: point.x, top: point.y, width: nodeWidth, height: nodeHeight }} onClick={() => setSelected(row.id)} aria-pressed={selectedRow?.id === row.id}>
            <span>{row.id === origin ? <Radio size={11} /> : <i />}{row.id === origin ? "Scenario origin" : statusLabel[status]}</span>
            <strong>{row.title}</strong>
          </button>;
        })}
      </div>
    </div>
    {selectedRow ? <div className="node-details">
      <h3>{selectedRow.title} <small>{selectedRow.department}</small></h3>
      <p>{selectedRow.consequence}</p>
      <ul>{related.map(edge => <li key={`${edge.source_id}/${edge.target_id}`}><strong>{requirements.find(row => row.id === edge.source_id)?.title} → {requirements.find(row => row.id === edge.target_id)?.title}</strong><br />{edge.reason}</li>)}</ul>
    </div> : <p className="map-hint"><ScanEye size={16} /> Follow the arrows to see downstream dependencies.</p>}
  </section>;
}
