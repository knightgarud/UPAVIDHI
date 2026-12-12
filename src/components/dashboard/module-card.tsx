
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";

interface ModuleCardProps {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  color: string;
  background: string;
}

export default function ModuleCard({
  title,
  description,
  href,
  icon: Icon,
  color,
  background,
}: ModuleCardProps) {
  return (
    <Link href={href} className="module-card">
      <div
        className="module-icon"
        style={{ background }}
      >
        <Icon size={19} color={color} />
      </div>

      <div style={{ flex: 1 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 5,
          }}
        >
          <span className="module-title">{title}</span>
          <ArrowUpRight
            size={15}
            color="var(--muted)"
          />
        </div>

        <div className="module-description">
          {description}
        </div>
      </div>
    </Link>
  );
}
