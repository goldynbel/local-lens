"use client";

import { Activity, ArrowRight, AudioLines, CheckCircle2, CircleAlert, Coins, Flag, Handshake, Megaphone, Settings, Star, Ticket, TriangleAlert, Users } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Assessment, Dependency, Status } from "../lib/simulation";
import { recommendationLabels, recommendationTones, statusLabels, titleCaseLabel } from "../lib/display-labels";

export const PROPERTY = "Zenkai Fighting Championship";

export const departments = {
  "Audience intelligence": { name: "Audience", Icon: Users },
  "Broadcast and distribution": { name: "Broadcast", Icon: AudioLines },
  Marketing: { name: "Marketing", Icon: Megaphone },
  "Commercial partnerships": { name: "Commercial", Icon: Handshake },
  Talent: { name: "Talent", Icon: Star },
  Operations: { name: "Operations", Icon: Settings },
  Ticketing: { name: "Ticketing", Icon: Ticket },
  Finance: { name: "Financial", Icon: Coins },
};

export function departmentInfo(name: string) {
  return departments[name as keyof typeof departments] ?? { name: titleCaseLabel(name), Icon: Activity };
}

export function downstreamDepths(edges: Dependency[], origin: string) {
  const depth = new Map([[origin, 0]]);
  const queue = [origin];
  for (let index = 0; index < queue.length; index++) {
    const id = queue[index];
    for (const edge of edges) {
      if (edge.source_id !== id || depth.has(edge.target_id)) continue;
      depth.set(edge.target_id, depth.get(id)! + 1);
      queue.push(edge.target_id);
    }
  }
  return depth;
}

export function verdict(result: Assessment) {
  const tone = recommendationTones[result.recommendation] ?? "ready";
  return { tone, label: recommendationLabels[tone], Icon: tone === "ready" ? CheckCircle2 : TriangleAlert };
}

export function Decision({ result }: { result: Assessment }) {
  const { tone, label, Icon } = verdict(result);
  return <span className={`decision ${tone}`} title={label}><Icon aria-hidden="true" />{label}</span>;
}

export function Badge({ status }: { status: Status }) {
  const Icon = status === "ready" ? CheckCircle2 : status === "at_risk" ? CircleAlert : TriangleAlert;
  return <span className={`status ${status}`}><Icon size={15} aria-hidden="true" />{statusLabels[status]}</span>;
}

export function Score({ value, fromValue = value, className = "" }: { value: number; fromValue?: number; className?: string }) {
  const last = useRef(fromValue);
  const [visible, setVisible] = useState(fromValue);
  useEffect(() => {
    const from = last.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (from === value) return;
    let frame: number;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const progress = Math.min((now - start) / 380, 1);
      const step = motion.matches ? 1 : 1 - (1 - progress) ** 3;
      last.current = Math.round(from + (value - from) * step);
      setVisible(last.current);
      if (progress < 1 && !motion.matches) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  // Keep the underlying value available immediately to assistive technology.
  return <strong className={`readiness-score ${className}`}><span className="sr-only">{value}%</span><span className="score-static" aria-hidden="true">{value}%</span><span className="score-animated" aria-hidden="true">{visible}%</span></strong>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="section-title"><i className="slashes" aria-hidden="true" />{children}</h2>;
}

export function Rules() {
  return <details className="rules"><summary>How Readiness Is Calculated</summary>
    <p>Readiness is the rounded weighted average across requirements. Ready earns full credit, at risk earns half, and blocked earns zero. A critical blocked requirement holds launch. Otherwise, below 65 defers commitment, 65–84 is conditional, and 85 or more proceeds with monitoring.</p>
    <p>A scenario blocks its origin. A blocked disruption applies the severity on each outgoing link. An at-risk disruption relays at-risk status. The strongest impact wins, and a requirement retains its baseline status if that is worse. Each requirement counts once.</p>
  </details>;
}

export function Forward({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button className="primary" onClick={onClick}>{children}<ArrowRight size={19} aria-hidden="true" /></button>;
}

export type SessionRun = { id: number; marketId: string; market: string; scenarioId: string; scenario: string; readiness: number; time: string };

export function ActivityRows({ runs, onOpen }: { runs: SessionRun[]; onOpen: (run: SessionRun) => void }) {
  if (!runs.length) return <p className="empty"><Flag size={17} /> No stress tests run in this session.</p>;
  return <ul className="activity-list">{runs.map(run => <li key={run.id}>
    <button onClick={() => onOpen(run)}><Activity size={18} /><span><strong>{titleCaseLabel(run.scenario)}</strong><small>{run.market} · <time dateTime={run.time}>{new Date(run.time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></small></span><b>{run.readiness}%</b><ArrowRight size={15} /></button>
  </li>)}</ul>;
}
