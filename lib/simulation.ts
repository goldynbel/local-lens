export type Status = "ready" | "at_risk" | "blocked";
export type Market = { id: string; name: string; country: string; code: string; position: number; note: string };
export type Requirement = {
  market_id: string; id: string; position: number; title: string; department: string;
  weight: number; critical: boolean; status: Status; consequence: string; action: string;
};
export type Dependency = {
  market_id: string; source_id: string; target_id: string; impact: Exclude<Status, "ready">; reason: string;
};
export type Scenario = {
  market_id: string; id: string; position: number; title: string; origin_id: string; description: string;
};
export type Dataset = {
  markets: Market[]; requirements: Requirement[]; dependencies: Dependency[]; scenarios: Scenario[];
};

export const statusLabel: Record<Status, string> = { ready: "Ready", at_risk: "At risk", blocked: "Blocked" };
const severity = { ready: 0, at_risk: 1, blocked: 2 };
const credit = { ready: 1, at_risk: 0.5, blocked: 0 };

function readiness(requirements: Requirement[], statuses: Map<string, Status>) {
  const total = requirements.reduce((sum, item) => sum + item.weight, 0);
  const earned = requirements.reduce((sum, item) => sum + item.weight * credit[statuses.get(item.id) ?? item.status], 0);
  return total ? Math.round(100 * earned / total) : 0;
}

export function assess(requirements: Requirement[], dependencies: Dependency[], scenario?: Scenario) {
  const baseline = new Map(requirements.map(item => [item.id, item.status]));
  const shock = new Map<string, Status>();
  const activeEdges = new Set<Dependency>();
  const origin = scenario && baseline.has(scenario.origin_id) ? scenario.origin_id : undefined;
  const outgoing = new Map<string, Dependency[]>();
  for (const edge of dependencies) {
    if (!baseline.has(edge.source_id) || !baseline.has(edge.target_id)) continue;
    const edges = outgoing.get(edge.source_id) ?? [];
    edges.push(edge);
    outgoing.set(edge.source_id, edges);
  }
  if (origin) {
    shock.set(origin, "blocked");
    const queue = [origin];
    for (let index = 0; index < queue.length; index++) {
      const source = queue[index];
      const sourceStatus = shock.get(source) ?? "ready";
      for (const edge of outgoing.get(source) ?? []) {
        activeEdges.add(edge);
        const next = sourceStatus === "blocked" ? edge.impact : "at_risk";
        if (severity[next] <= severity[shock.get(edge.target_id) ?? "ready"]) continue;
        shock.set(edge.target_id, next);
        queue.push(edge.target_id);
      }
    }
  }

  const statuses = new Map(requirements.map(item => {
    const impact = shock.get(item.id) ?? "ready";
    return [item.id, severity[impact] > severity[item.status] ? impact : item.status] as const;
  }));
  const affected = requirements.filter(item => shock.has(item.id));
  const changed = affected.filter(item => statuses.get(item.id) !== item.status);
  const blockers = requirements.filter(item => item.critical && statuses.get(item.id) === "blocked");
  const actions = requirements.filter(item => statuses.get(item.id) !== "ready").sort((a, b) =>
    Number(blockers.includes(b)) - Number(blockers.includes(a)) ||
    severity[statuses.get(b.id)!] - severity[statuses.get(a.id)!] ||
    Number(b.id === origin) - Number(a.id === origin) ||
    b.weight - a.weight || a.position - b.position
  );
  const original = readiness(requirements, baseline);
  const revised = readiness(requirements, statuses);
  return {
    original, revised, delta: revised - original, statuses, affected, changed, blockers, actions,
    departments: [...new Set(affected.map(item => item.department))], activeEdges,
    recommendation: blockers.length ? "Hold launch" : revised < 65 ? "Defer commitment" :
      revised < 85 ? "Proceed with conditions" : "Proceed with monitoring",
  };
}

export type Assessment = ReturnType<typeof assess>;
