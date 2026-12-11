import type { Dependency, Requirement, Scenario } from "./simulation";

const scenarioId = "broadcast-commercial-asset-failure";
const originId = "feed";
const londonImpactIds = ["run", "campaign", "insight", "sponsor", "reserve"];

export const londonFrameRate = {
  master: "59.94 fps",
  requirement: "25 fps",
  headline: "Small detail, big consequences",
  insight: "A frame rate mismatch may seem like a minor production issue, but its commercial impact extends far beyond broadcast.",
  action: "Reformat the commercial to meet UK broadcast technical specifications, generate a new master and resubmit for approval.",
  consequence: "The existing commercial cannot air until it is remediated and approved.",
} as const;

export function isLondonFrameRateScenario(scenario?: Scenario) {
  return isCommercialAssetFailure(scenario) && scenario?.market_id === "london";
}

export function commercialAssetScenario(marketId: string, requirements: Requirement[], dependencies: Dependency[]): Scenario | undefined {
  const isLondon = marketId === "london";
  const needed = isLondon ? londonImpactIds : ["campaign", "sponsor", "finance"];
  const hasRequirements = [originId, ...needed].every(id => requirements.some(row => row.id === id));
  const hasFinancialLink = isLondon || dependencies.some(edge => edge.source_id === "sponsor" && edge.target_id === "finance");
  if (!hasRequirements || !hasFinancialLink) return undefined;
  return {
    id: scenarioId,
    market_id: marketId,
    title: "Broadcast Commercial Asset Failure",
    origin_id: originId,
    description: isLondon ?
      `The UK broadcaster rejects the ${londonFrameRate.master} US commercial master because it requires ${londonFrameRate.requirement}. ${londonFrameRate.consequence}` :
      "The feed passes its technical checks, but the sponsored broadcast graphics and promotional clips miss their delivery deadline.",
    position: -1,
  };
}

export function scenarioInputs(requirements: Requirement[], dependencies: Dependency[], scenario?: Scenario) {
  if (scenario?.id !== scenarioId) return { requirements, dependencies };
  if (isLondonFrameRateScenario(scenario)) {
    const updates: Record<string, Pick<Requirement, "title" | "consequence" | "action">> = {
      [originId]: { title: "Broadcast Commercial Asset Approval", consequence: londonFrameRate.consequence, action: londonFrameRate.action },
      run: { title: "Production Remediation and Asset Resubmission", consequence: "Production must create a compliant master, run quality checks and resubmit it before the commercial can return to the schedule.", action: "Assign production and broadcast QA owners and confirm the resubmission timeline." },
      campaign: { title: "Paid Media Launch and Scheduling", consequence: "Booked slots may need to move while the broadcaster reviews the revised master.", action: "Hold the affected spots and negotiate make-good or alternate placements." },
      insight: { title: "Promotional Window and Audience Acquisition", consequence: "A shorter promotional window reduces the opportunity to reach and acquire the planned audience.", action: "Reforecast audience acquisition and prioritize placements in the remaining window." },
      sponsor: { title: "Sponsorship Exposure Commitments", consequence: "Delayed or lost spots can reduce the sponsor exposure promised in the campaign.", action: "Confirm the exposed commitments with sponsors and agree on make-good inventory." },
      reserve: { title: "Financial Contingency and Incremental Production Costs", consequence: "Reformatting, quality checks and resubmission consume production contingency.", action: "Estimate incremental production costs and reserve contingency for the revised master and QA." },
    };
    const impactedSources = new Set([originId, ...londonImpactIds]);
    return {
      requirements: requirements.map(row => ({ ...row, ...updates[row.id] })),
      dependencies: [
        ...dependencies.filter(edge => !impactedSources.has(edge.source_id)),
        { market_id: scenario.market_id, source_id: originId, target_id: "run", impact: "blocked", reason: updates.run.consequence },
        { market_id: scenario.market_id, source_id: originId, target_id: "campaign", impact: "at_risk", reason: updates.campaign.consequence },
        { market_id: scenario.market_id, source_id: originId, target_id: "sponsor", impact: "at_risk", reason: updates.sponsor.consequence },
        { market_id: scenario.market_id, source_id: "campaign", target_id: "insight", impact: "at_risk", reason: updates.insight.consequence },
        { market_id: scenario.market_id, source_id: "run", target_id: "reserve", impact: "at_risk", reason: updates.reserve.consequence },
      ] satisfies Dependency[],
    };
  }
  // Model commercial delivery using the existing broadcast gate's weight and
  // baseline status. Replace only its outgoing links for this simulation.
  const commercialRequirements = requirements.map(row => row.id === originId ? {
    ...row,
    title: "Broadcast commercial asset delivery",
    consequence: "The certified feed can air, but missing assets prevent the planned promotional placements and sponsor integrations.",
    action: "Approve a replacement commercial asset package and confirm revised delivery with broadcast and sponsors.",
  } : row);
  const commercialDependencies: Dependency[] = [
    ...dependencies.filter(edge => edge.source_id !== originId),
    { market_id: scenario.market_id, source_id: originId, target_id: "campaign", impact: "at_risk", reason: "Missing promotional clips put scheduled campaign placements at risk." },
    { market_id: scenario.market_id, source_id: originId, target_id: "sponsor", impact: "blocked", reason: "Without approved sponsored graphics, the contracted integrations cannot run as agreed." },
  ];
  return { requirements: commercialRequirements, dependencies: commercialDependencies };
}

export function isCommercialAssetFailure(scenario?: Scenario) {
  return scenario?.id === scenarioId;
}
