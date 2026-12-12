
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
  LayoutDashboard,
  MoonStar,
  BookOpen,
  BrainCircuit,
  Sparkles,
  Target,
  LogOut,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Sleep Tracker",
    href: "/sleep",
    icon: MoonStar,
  },
  {
    name: "Book Observations",
    href: "/books",
    icon: BookOpen,
  },
  {
    name: "UPAVIDHI AI",
    href: "/ai",
    icon: BrainCircuit,
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof Error
          ? error.message
          : "Unable to log out. Please try again."
      );

      setLoggingOut(false);
    }
  }

  return (
    <aside className="sidebar">
      <Link href="/dashboard" className="brand">
        <div className="brand-mark">U</div>

        <div>
          <div className="brand-name">UPAVIDHI</div>
          <div className="brand-subtitle">
            PERSONAL GROWTH SYSTEM
          </div>
        </div>
      </Link>

      <div className="nav-label">MAIN MENU</div>

      <nav className="nav-list">
        {navigation.map((item) => {
          const Icon = item.icon;

          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" &&
              pathname.startsWith(item.href + "/"));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${active ? "active" : ""}`}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-note">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <Sparkles size={15} color="#9285ff" />
            Small steps matter
          </div>

          <p>
            Every day is another opportunity to
            become a better version of yourself.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            padding: "8px 10px",
            color: "var(--muted)",
            fontSize: 11,
          }}
        >
          <Target size={16} />
          <span>Consistency over perfection</span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            width: "100%",
            padding: "11px 12px",
            marginTop: 12,
            borderRadius: 9,
            border: "1px solid rgba(239, 68, 68, 0.18)",
            background: "rgba(239, 68, 68, 0.07)",
            color: "#f87171",
            fontSize: 13,
            fontWeight: 600,
            cursor: loggingOut ? "not-allowed" : "pointer",
            opacity: loggingOut ? 0.6 : 1,
          }}
        >
          <LogOut size={17} />
          <span>
            {loggingOut ? "Logging out..." : "Logout"}
          </span>
        </button>

        {logoutError && (
          <p
            role="alert"
            style={{
              color: "#f87171",
              fontSize: 11,
              marginTop: 8,
              padding: "0 8px",
            }}
          >
            {logoutError}
          </p>
        )}
      </div>
    </aside>
  );
}
