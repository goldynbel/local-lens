import Image from "next/image";
import { Target } from "lucide-react";
import { statusLabel, type Assessment, type Requirement, type Scenario } from "../lib/simulation";

type Props = {
  marketName: string;
  requirements: Requirement[];
  result: Assessment;
  scenario?: Scenario;
  isBrief?: boolean;
};

export default function LennysLens({ marketName, requirements, result, scenario, isBrief }: Props) {
  const priority = result.actions[0];
  const origin = requirements.find(row => row.id === scenario?.origin_id);
  const downstream = [...result.activeEdges].find(edge =>
    edge.source_id === origin?.id && edge.impact === "blocked"
  ) ?? [...result.activeEdges].find(edge => edge.source_id === origin?.id);

  const pose = isBrief ? "recommend" : scenario ? "discover" : "investigate";
  const line = isBrief ? "Here’s the play." :
    scenario ? "Watch the ripple effect." :
    priority && result.statuses.get(priority.id) === "blocked" ? "Small detail. Big consequences." :
    "Looking good isn’t the same as being ready.";

  let observation = `${marketName} is at ${result.revised}% readiness.`;
  if (origin) {
    const count = result.departments.length;
    observation = `${origin.title} is blocked. ${count} ${count === 1 ? "department is" : "departments are"} affected, and readiness moves from ${result.original}% to ${result.revised}%.`;
  } else if (priority) {
    observation += ` ${priority.title} is ${statusLabel[result.statuses.get(priority.id) ?? priority.status].toLowerCase()}.`;
  } else {
    observation += " Every assessed requirement is ready.";
  }

  const implication = downstream?.reason ?? priority?.consequence ??
    "Changes to a launch requirement can affect dependent teams as commitments become binding.";
  const action = priority?.action ?? "Confirm requirement owners and keep monitoring dependencies before committing.";

  return <aside className="panel lenny">
    <div className="lenny-copy">
      <div className="lenny-heading"><Target size={18} aria-hidden="true" /><h2>Lenny’s Lens</h2><span>{marketName} · {scenario ? "Scenario" : "Baseline"}</span></div>
      <div aria-live="polite" aria-atomic="true">
        <p className="lenny-line">{line}</p>
        <dl className="lenny-insight">
          <div><dt>Observation</dt><dd>{observation}</dd></div>
          <div><dt>Commercial implication</dt><dd>{implication}</dd></div>
          <div><dt>Next move</dt><dd>{isBrief && <strong>{result.recommendation}. </strong>}{action}</dd></div>
        </dl>
      </div>
    </div>
    <div className="lenny-stage" aria-hidden="true">
      <Image src={`/lenny/${pose}.webp`} alt="" width={540} height={540} unoptimized />
    </div>
  </aside>;
}
