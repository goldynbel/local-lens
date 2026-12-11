import type { Dependency, Requirement, Scenario } from "./simulation";

const scenarioId = "broadcast-commercial-asset-failure";
const originId = "feed";

export function commercialAssetScenario(marketId: string, requirements: Requirement[], dependencies: Dependency[]): Scenario | undefined {
  const hasRequirements = [originId, "campaign", "sponsor", "finance"].every(id => requirements.some(row => row.id === id));
  const hasFinancialLink = dependencies.some(edge => edge.source_id === "sponsor" && edge.target_id === "finance");
  if (!hasRequirements || !hasFinancialLink) return undefined;
  return {
    id: scenarioId,
    market_id: marketId,
    title: "Broadcast Commercial Asset Failure",
    origin_id: originId,
    description: "The feed passes its technical checks, but the sponsored broadcast graphics and promotional clips miss their delivery deadline.",
    position: -1,
  };
}

export function scenarioInputs(requirements: Requirement[], dependencies: Dependency[], scenario?: Scenario) {
  if (scenario?.id !== scenarioId) return { requirements, dependencies };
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
