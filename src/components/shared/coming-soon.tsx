
import type { LucideIcon } from "lucide-react";
import { Sparkles } from "lucide-react";

interface ComingSoonProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export default function ComingSoon({
  title,
  description,
  icon: Icon,
}: ComingSoonProps) {
  return (
    <div className="dashboard-content">
      <div className="panel coming-soon">
        <div className="coming-soon-icon">
          <Icon size={30} />
        </div>

        <div
          style={{
            color: "var(--primary)",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: 1.5,
            marginBottom: 12,
          }}
        >
          UPAVIDHI MODULE
        </div>

        <h1 className="welcome-title">
          {title}
        </h1>

        <p
          style={{
            color: "var(--muted)",
            fontSize: 13,
            lineHeight: 1.8,
            maxWidth: 430,
            margin: "14px auto 22px",
          }}
        >
          {description}
        </p>

        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "10px 14px",
            background: "var(--primary-light)",
            color: "var(--primary)",
            borderRadius: 10,
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          <Sparkles size={15} />
          Module development coming soon
        </div>
      </div>
    </div>
  );
}
