"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CalendarDays } from "lucide-react";
import ThemeToggle from "./theme-toggle";
import { createClient } from "@/lib/supabase/client";

const pageNames: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/sleep": "Sleep Tracker",
  "/books": "Book Observations",
  "/ai": "UPAVIDHI AI",
};

export default function Topbar() {
  const pathname = usePathname();

  const [currentDate, setCurrentDate] = useState("");
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    const date = new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date());

    setCurrentDate(date);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadUserProfile() {
      try {
        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          return;
        }

        const {
          data: profile,
          error: profileError,
        } = await supabase
          .from("profiles")
          .select("display_name")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          console.error("Profile retrieval failed:", profileError.message);
          return;
        }

        if (isMounted) {
          setDisplayName(profile?.display_name?.trim() || "");
        }
      } catch (error) {
        console.error("Unable to load user profile:", error);
      }
    }

    loadUserProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const title = pageNames[pathname] || "UPAVIDHI";

  const avatarInitial = displayName
    ? displayName.charAt(0).toUpperCase()
    : "U";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div>
          <div className="page-eyebrow">
            PERSONAL GROWTH SYSTEM
          </div>

          <div className="page-title">{title}</div>
        </div>
      </div>

      <div className="topbar-right">
        <div
          className="date-chip"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CalendarDays size={15} />
          {currentDate || "Loading date..."}
        </div>

        <ThemeToggle />

        <div
          className="profile-avatar"
          title={displayName || "Your profile"}
        >
          {avatarInitial}
        </div>
      </div>
    </header>
  );
}