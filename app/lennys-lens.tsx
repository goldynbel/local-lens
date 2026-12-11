import Image from "next/image";
import type { ReactNode } from "react";

export type LennyPose = "scout" | "analyst" | "strategist" | "risk" | "advisor";

const alt: Record<LennyPose, string> = {
  scout: "Lenny, a magnifying-glass mascot, shading his lens as he scouts",
  analyst: "Lenny inspecting a detail through a handheld magnifier",
  strategist: "Lenny considering a bar chart",
  risk: "Lenny raising both hands in surprise as he spots a risk",
  advisor: "Lenny smiling and presenting a checklist",
};

export default function LennysLens({ pose, role, line, intro, children, className = "" }: {
  pose: LennyPose; role: string; line: string; intro?: ReactNode; children?: ReactNode; className?: string;
}) {
  return <aside className={`panel lens ${className}`}>
    <div className="lens-hero">
      <div className="lens-heading">
        <h2 className="section-title"><i className="slashes" aria-hidden="true" />Lenny’s Lens</h2>
        <p className="eyebrow">{role}</p>
        <p className="lens-line">{line}</p>
        {intro && <div className="lens-intro">{intro}</div>}
      </div>
      <Image className="lens-art" data-pose={pose} key={pose} src={`/lenny-v2/lenny-${pose}.png`} width={220} height={300} alt={alt[pose]} unoptimized />
    </div>
    {children && <div className="lens-content">{children}</div>}
  </aside>;
}
