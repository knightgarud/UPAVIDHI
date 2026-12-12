
"use client";

import { useEffect, useState } from "react";
import {
  Target,
  Pencil,
  Check,
  X,
  BookOpen,
  CalendarDays,
  TrendingUp,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

interface ReadingGoalsProps {
  records: {
    reading_date: string;
    pages_read: number;
  }[];
}

export default function ReadingGoals({
  records,
}: ReadingGoalsProps) {
  const [dailyTarget, setDailyTarget] = useState(20);
  const [editedTarget, setEditedTarget] = useState("20");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [today, setToday] = useState("");

  // Get today's date in India Standard Time.

  useEffect(() => {
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    if (year && month && day) {
      setToday(`${year}-${month}-${day}`);
    }
  }, []);

  // Fetch the existing daily reading goal.

  useEffect(() => {
    async function fetchGoal() {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please log in to view your reading goal.");
        setLoading(false);
        return;
      }

      const { data, error: goalError } = await supabase
        .from("user_goals")
        .select("reading_target_pages")
        .eq("user_id", user.id)
        .maybeSingle();

      if (goalError) {
        setError(goalError.message);
      } else if (data) {
        const target = data.reading_target_pages ?? 20;
        setDailyTarget(target);
        setEditedTarget(String(target));
      }

      setLoading(false);
    }

    fetchGoal();
  }, []);

  // Calculate today's pages.

  const todayPages = today
    ? records
        .filter((record) => record.reading_date === today)
        .reduce((total, record) => total + record.pages_read, 0)
    : 0;

  // Calculate weekly pages using the last seven calendar days.

  const weeklyPages = today
    ? (() => {
        const [year, month, day] = today.split("-").map(Number);
        const endDate = new Date(Date.UTC(year, month - 1, day));

        const startDate = new Date(endDate);
        startDate.setUTCDate(startDate.getUTCDate() - 6);

        const start = [
          startDate.getUTCFullYear(),
          String(startDate.getUTCMonth() + 1).padStart(2, "0"),
          String(startDate.getUTCDate()).padStart(2, "0"),
        ].join("-");

        return records
          .filter(
            (record) =>
              record.reading_date >= start &&
              record.reading_date <= today
          )
          .reduce((total, record) => total + record.pages_read, 0);
      })()
    : 0;

  const weeklyTarget = dailyTarget * 7;

  const dailyProgress =
    dailyTarget > 0
      ? Math.min((todayPages / dailyTarget) * 100, 100)
      : 0;

  const weeklyProgress =
    weeklyTarget > 0
      ? Math.min((weeklyPages / weeklyTarget) * 100, 100)
      : 0;

  // Save a new reading target.

  async function handleSaveGoal() {
    const newTarget = Number(editedTarget);

    if (
      !Number.isInteger(newTarget) ||
      newTarget < 1 ||
      newTarget > 1000
    ) {
      setError("Enter a whole number between 1 and 1000.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Your session has expired. Please log in again.");
        return;
      }

      const { error: updateError } = await supabase
        .from("user_goals")
        .update({
          reading_target_pages: newTarget,
        })
        .eq("user_id", user.id);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setDailyTarget(newTarget);
      setEditedTarget(String(newTarget));
      setEditing(false);
    } catch {
      setError("Unable to update your reading goal.");
    } finally {
      setSaving(false);
    }
  }

  function handleCancelEdit() {
    setEditedTarget(String(dailyTarget));
    setEditing(false);
    setError("");
  }

  return (
    <section className="panel space-y-6">
      {/* HEADER */}

      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Target size={20} className="text-[var(--primary)]" />

            <h2 className="text-lg font-semibold">
              Reading Goals
            </h2>
          </div>

          <p className="mt-1 text-sm text-[var(--muted)]">
            Build consistency, one page at a time.
          </p>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm transition-colors hover:bg-[var(--surface)] disabled:opacity-50"
          >
            <Pencil size={15} />
            Edit Goal
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-[var(--muted)]">
          Loading your reading goals...
        </p>
      ) : (
        <>
          {/* GOAL EDITOR */}

          {editing && (
            <div className="rounded-xl border border-[var(--border)] p-4">
              <label className="mb-2 block text-sm font-medium">
                Daily Reading Target (pages)
              </label>

              <input
                type="number"
                min="1"
                max="1000"
                step="1"
                value={editedTarget}
                onChange={(e) => setEditedTarget(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
              />

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveGoal}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                >
                  <Check size={16} />
                  {saving ? "Saving..." : "Save Goal"}
                </button>

                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2 text-sm"
                >
                  <X size={16} />
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* DAILY AND WEEKLY PROGRESS */}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* DAILY GOAL */}

            <div className="rounded-xl bg-[var(--surface)] p-5">
              <div className="flex items-center gap-2">
                <BookOpen size={17} className="text-[var(--primary)]" />

                <h3 className="text-sm font-semibold">
                  Daily Reading Goal
                </h3>
              </div>

              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-3xl font-semibold">
                    {todayPages}
                    <span className="text-base font-normal text-[var(--muted)]">
                      {" "}/ {dailyTarget}
                    </span>
                  </p>

                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Pages read today
                  </p>
                </div>

                <p className="text-lg font-semibold text-[var(--primary)]">
                  {Math.round(dailyProgress)}%
                </p>
              </div>

              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-500"
                  style={{ width: `${dailyProgress}%` }}
                />
              </div>

              <p className="mt-3 text-xs text-[var(--muted)]">
                {todayPages >= dailyTarget
                  ? "Daily goal achieved. Great work!"
                  : `${dailyTarget - todayPages} more pages to reach today's goal.`}
              </p>
            </div>

            {/* WEEKLY GOAL */}

            <div className="rounded-xl bg-[var(--surface)] p-5">
              <div className="flex items-center gap-2">
                <CalendarDays
                  size={17}
                  className="text-[var(--primary)]"
                />

                <h3 className="text-sm font-semibold">
                  Weekly Reading Goal
                </h3>
              </div>

              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-3xl font-semibold">
                    {weeklyPages}
                    <span className="text-base font-normal text-[var(--muted)]">
                      {" "}/ {weeklyTarget}
                    </span>
                  </p>

                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Pages in the last 7 days
                  </p>
                </div>

                <p className="text-lg font-semibold text-[var(--primary)]">
                  {Math.round(weeklyProgress)}%
                </p>
              </div>

              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-500"
                  style={{ width: `${weeklyProgress}%` }}
                />
              </div>

              <p className="mt-3 text-xs text-[var(--muted)]">
                {weeklyPages >= weeklyTarget
                  ? "Weekly goal achieved. Excellent consistency!"
                  : `${weeklyTarget - weeklyPages} more pages to reach this week's goal.`}
              </p>
            </div>
          </div>

          {/* GOAL INFORMATION */}

          <div className="flex items-start gap-3 rounded-xl border border-[var(--border)] p-4">
            <TrendingUp
              size={18}
              className="mt-0.5 shrink-0 text-[var(--primary)]"
            />

            <div>
              <p className="text-sm font-medium">
                Your weekly target is automatically calculated.
              </p>

              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                Your daily target of {dailyTarget} pages becomes a weekly
                target of {weeklyTarget} pages. Progress is calculated
                using your reading sessions from the last seven calendar
                days.
              </p>
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-500">
              {error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
