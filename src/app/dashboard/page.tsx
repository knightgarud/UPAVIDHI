
"use client";

import { useEffect, useState } from "react";

import {
  MoonStar,
  BookOpen,
  Sparkles,
  ArrowRight,
  Clock,
} from "lucide-react";

import Link from "next/link";

import StatCard from "@/components/dashboard/stat-card";
import WeeklyChart from "@/components/dashboard/weekly-chart";
import ModuleCard from "@/components/dashboard/module-card";

import { getDashboardData } from "@/lib/calculations/dashboard";

import type { DashboardData } from "@/lib/types/dashboard";

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours}h`;

  return `${hours}h ${remainingMinutes}m`;
}

function getPercentage(actual: number, target: number): number {
  if (target <= 0) return 0;

  return Math.min(
    100,
    Math.round((actual / target) * 100)
  );
}

export default function DashboardPage() {
  const [today, setToday] = useState("");

  const [dashboardData, setDashboardData] =
    useState<DashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const formattedDate = new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(new Date());

    setToday(formattedDate);
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const data = await getDashboardData();

        if (isMounted) {
          setDashboardData(data);
        }
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to load dashboard data.";

        if (isMounted) {
          setError(message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const stats = dashboardData?.stats;
  const progress = dashboardData?.progress;
  const goals = dashboardData?.goals;

  const focusItems = dashboardData
    ? [
        {
          name: "Sleep target",
          value: `${formatDuration(progress!.sleepMinutes)} / ${formatDuration(goals!.sleepTargetMinutes)}`,
          percentage: getPercentage(
            progress!.sleepMinutes,
            goals!.sleepTargetMinutes
          ),
          color: "#9285ff",
        },
        {
          name: "Reading target",
          value: `${progress!.readingPages} / ${goals!.readingTargetPages} pages`,
          percentage: getPercentage(
            progress!.readingPages,
            goals!.readingTargetPages
          ),
          color: "#60a5fa",
        },
      ]
    : [];

  return (
    <div className="dashboard-content">

      {/* Welcome Section */}

      <section className="welcome-section">
        <div>
          <div
            style={{
              color: "var(--primary)",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 1.5,
              marginBottom: 12,
            }}
          >
            YOUR PERSONAL GROWTH SPACE
          </div>

          <h1 className="welcome-title">
            Your progress, your journey.
          </h1>

          <p className="welcome-description">
            Small improvements every day lead to
            remarkable changes over time.
          </p>
        </div>

        <div className="date-chip">
          {today || "Loading date..."}
        </div>
      </section>

      {/* Loading State */}

      {loading && (
        <div className="panel">
          Loading your personal growth data...
        </div>
      )}

      {/* Error State */}

      {!loading && error && (
        <div className="panel">
          <div
            style={{
              color: "#f87171",
              marginBottom: 12,
            }}
          >
            Unable to load your dashboard
          </div>

          <p
            style={{
              color: "var(--muted)",
              fontSize: 12,
            }}
          >
            {error}
          </p>

          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: 16,
              padding: "9px 16px",
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              color: "var(--foreground)",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      )}

      {/* Dashboard Content */}

      {!loading && !error && dashboardData && (
        <>

          {/* Statistics Cards */}

          <section className="stats-grid">

            <StatCard
              title="Sleep Duration"
              value={formatDuration(stats!.sleepMinutes)}
              description="Today's recorded sleep"
              icon={MoonStar}
              color="#9285ff"
              background="rgba(146,133,255,0.13)"
            />

            <StatCard
              title="Pages Read"
              value={stats!.pagesRead.toLocaleString("en-IN")}
              description="Pages read today"
              icon={BookOpen}
              color="#60a5fa"
              background="rgba(96,165,250,0.13)"
            />

          </section>

          {/* Main Analytics */}

          <section className="dashboard-grid">

            <WeeklyChart data={dashboardData.weeklyData} />

            <div className="panel">

              <div className="panel-heading">
                <div>
                  <div className="panel-title">
                    Daily Focus
                  </div>

                  <div className="panel-subtitle">
                    Your personal growth checklist
                  </div>
                </div>

                <Sparkles
                  size={18}
                  color="var(--primary)"
                />
              </div>

              <div style={{ display: "grid", gap: 23 }}>

                {focusItems.map((item) => (
                  <div key={item.name}>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                        fontSize: 11,
                      }}
                    >
                      <span style={{ fontWeight: 650 }}>
                        {item.name}
                      </span>

                      <span style={{ color: "var(--muted)" }}>
                        {item.value}
                      </span>
                    </div>

                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${item.percentage}%`,
                          background: item.color,
                        }}
                      />
                    </div>

                  </div>
                ))}

              </div>

              <p
                style={{
                  color: "var(--muted)",
                  fontSize: 10,
                  marginTop: 24,
                  lineHeight: 1.6,
                }}
              >
                Progress is calculated using your recorded
                sleep and reading activities.
              </p>

            </div>

          </section>

          {/* Application Modules */}

          <section style={{ marginBottom: 25 }}>

            <div className="panel-heading">

              <div>
                <div className="panel-title">
                  Your Modules
                </div>

                <div className="panel-subtitle">
                  Your personal growth essentials
                </div>
              </div>

              <span
                style={{
                  fontSize: 10,
                  color: "var(--muted)",
                }}
              >
                2 CORE MODULES
              </span>

            </div>

            <div className="module-grid">

              <ModuleCard
                title="Sleep Tracker"
                description="Monitor your sleep cycle and consistency."
                href="/sleep"
                icon={MoonStar}
                color="#9285ff"
                background="rgba(146,133,255,0.13)"
              />

              <ModuleCard
                title="Book Observations"
                description="Capture lessons and apply what you read."
                href="/books"
                icon={BookOpen}
                color="#60a5fa"
                background="rgba(96,165,250,0.13)"
              />

            </div>

          </section>

          {/* Recent Activity */}

          <section className="panel">

            <div className="panel-heading">

              <div>
                <div className="panel-title">
                  Recent Activity
                </div>

                <div className="panel-subtitle">
                  Your latest personal growth activities
                </div>
              </div>

              <Clock
                size={18}
                color="var(--primary)"
              />

            </div>

            <div className="activity-list">

              {dashboardData.activities.length === 0 ? (
                <p
                  style={{
                    color: "var(--muted)",
                    fontSize: 12,
                  }}
                >
                  No activities recorded yet. Start tracking
                  your progress to see your activity here.
                </p>
              ) : (
                dashboardData.activities.map((activity) => (

                  <div
                    className="activity-item"
                    key={activity.id}
                  >

                    <div
                      className="activity-dot"
                      style={{
                        background: activity.color,
                      }}
                    />

                    <div style={{ flex: 1 }}>

                      <div className="activity-name">
                        {activity.title}
                      </div>

                      <div className="activity-time">
                        {activity.detail}
                      </div>

                    </div>

                    <div
                      style={{
                        color: "var(--muted)",
                        fontSize: 10,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {activity.time}
                    </div>

                  </div>

                ))
              )}

            </div>

          </section>

        </>
      )}

      {/* Footer Message */}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 7,
          color: "var(--muted)",
          fontSize: 10,
          marginTop: 30,
        }}
      >
        <Sparkles
          size={13}
          color="var(--primary)"
        />

        Built for consistency. Designed for growth.

      </div>

    </div>
  );
}
