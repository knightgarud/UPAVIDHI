
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MoonStar,
  Clock3,
  Trash2,
  Pencil,
  Star,
  Target,
  Activity,
  TrendingUp,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import { createClient } from "@/lib/supabase/client";
import SleepForm, {
  type SleepRecord,
} from "@/components/sleep/sleep-form";

const TIME_ZONE = "Asia/Kolkata";

interface SleepAnalytics {
  averageDuration: number;
  averageQuality: number;
  goalAchievement: number;
  achievedDays: number;
  recordedDays: number;
  averageBedtime: string;
  averageWakeTime: string;
  weeklyData: {
    day: string;
    date: string;
    hours: number;
  }[];
}

// Get today's date in IST.
// This function is called only during data fetching.
function getTodayDate() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Unable to calculate today's date.");
  }

  return `${year}-${month}-${day}`;
}

function getLastSevenDates() {
  const today = getTodayDate();
  const todayDate = new Date(`${today}T12:00:00Z`);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(todayDate);
    date.setUTCDate(date.getUTCDate() - (6 - index));

    return date.toISOString().slice(0, 10);
  });
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}m`;
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: TIME_ZONE,
  });
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function averageClockTime(values: number[]) {
  if (values.length === 0) return "--";

  const radians = values.map(
    (value) => (value / 1440) * 2 * Math.PI
  );

  const sin = radians.reduce(
    (total, value) => total + Math.sin(value),
    0
  );

  const cos = radians.reduce(
    (total, value) => total + Math.cos(value),
    0
  );

  const angle = Math.atan2(sin, cos);
  const normalizedAngle = (angle + 2 * Math.PI) % (2 * Math.PI);

  const averageMinutes =
    Math.round((normalizedAngle / (2 * Math.PI)) * 1440) % 1440;

  const hours = Math.floor(averageMinutes / 60);
  const minutes = averageMinutes % 60;

  return new Date(
    Date.UTC(2026, 0, 1, hours, minutes)
  ).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });
}

function getClockMinutes(value: string) {
  const time = new Date(value);

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(time);

  const hour = Number(
    parts.find((part) => part.type === "hour")?.value
  );

  const minute = Number(
    parts.find((part) => part.type === "minute")?.value
  );

  return hour * 60 + minute;
}

function calculateAnalytics(
  records: SleepRecord[],
  dates: string[],
  targetMinutes: number
): SleepAnalytics {
  const dateRecords = dates.map((date) =>
    records.find((record) => record.sleep_date === date)
  );

  const recordedRecords = dateRecords.filter(
    (record): record is SleepRecord => Boolean(record)
  );

  const totalMinutes = recordedRecords.reduce(
    (total, record) => total + (record.duration_minutes ?? 0),
    0
  );

  const qualityRecords = recordedRecords.filter(
    (record) => record.sleep_quality !== null
  );

  const averageQuality =
    qualityRecords.length > 0
      ? qualityRecords.reduce(
          (total, record) => total + (record.sleep_quality ?? 0),
          0
        ) / qualityRecords.length
      : 0;

  const achievedDays = recordedRecords.filter(
    (record) => record.duration_minutes >= targetMinutes
  ).length;

  const goalAchievement =
    recordedRecords.length > 0
      ? (achievedDays / recordedRecords.length) * 100
      : 0;

  const weeklyData = dates.map((date) => {
    const record = records.find(
      (item) => item.sleep_date === date
    );

    const dateObject = new Date(`${date}T12:00:00Z`);

    return {
      day: new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        timeZone: "UTC",
      }).format(dateObject),
      date,
      hours: record
        ? Number((record.duration_minutes / 60).toFixed(1))
        : 0,
    };
  });

  const bedtimeValues = recordedRecords.map((record) =>
    getClockMinutes(record.bedtime)
  );

  const wakeTimeValues = recordedRecords.map((record) =>
    getClockMinutes(record.wake_time)
  );

  return {
    averageDuration:
      recordedRecords.length > 0
        ? Math.round(totalMinutes / recordedRecords.length)
        : 0,

    averageQuality,

    goalAchievement,

    achievedDays,

    recordedDays: recordedRecords.length,

    averageBedtime: averageClockTime(bedtimeValues),

    averageWakeTime: averageClockTime(wakeTimeValues),

    weeklyData,
  };
}

export default function SleepPage() {
  const [records, setRecords] = useState<SleepRecord[]>([]);
  const [sleepGoal, setSleepGoal] = useState(480);

  // Dates are populated after the component loads.
  const [analyticsDates, setAnalyticsDates] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editingRecord, setEditingRecord] =
    useState<SleepRecord | null>(null);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      // Calculate dates only when fetching data.
      const dates = getLastSevenDates();
      setAnalyticsDates(dates);

      const [recordsResult, goalsResult] = await Promise.all([
        supabase
          .from("sleep_records")
          .select(
            "id, sleep_date, bedtime, wake_time, duration_minutes, sleep_quality, notes"
          )
          .gte("sleep_date", dates[0])
          .lte("sleep_date", dates[6])
          .order("sleep_date", { ascending: false }),

        supabase
          .from("user_goals")
          .select("sleep_target_minutes")
          .maybeSingle(),
      ]);

      if (recordsResult.error) {
        throw new Error(recordsResult.error.message);
      }

      if (goalsResult.error) {
        throw new Error(goalsResult.error.message);
      }

      setRecords(recordsResult.data ?? []);
      setSleepGoal(
        goalsResult.data?.sleep_target_minutes ?? 480
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load sleep records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this sleep record?"
    );

    if (!confirmed) return;

    const supabase = createClient();

    const { error: deleteError } = await supabase
      .from("sleep_records")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    if (editingRecord?.id === id) {
      setEditingRecord(null);
    }

    await fetchRecords();
  }

  async function handleSaved() {
    await fetchRecords();
  }

  // Safe during server prerender because no current date is calculated here.
  const analytics = calculateAnalytics(
    records,
    analyticsDates,
    sleepGoal
  );

  const progressPercentage =
    sleepGoal > 0
      ? Math.min(
          100,
          (analytics.averageDuration / sleepGoal) * 100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}

      <div>
        <div className="flex items-center gap-3">
          <div className="stat-icon">
            <MoonStar size={22} />
          </div>

          <div>
            <h1 className="text-2xl font-semibold">
              Sleep Tracker
            </h1>

            <p className="text-sm text-[var(--muted)]">
              Monitor your sleep duration, quality and consistency.
            </p>
          </div>
        </div>
      </div>

      {/* Sleep Analytics */}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">
            Sleep Analytics
          </h2>

          <p className="text-sm text-[var(--muted)]">
            Your sleep performance over the last seven days
          </p>
        </div>

        {loading ? (
          <div className="panel py-10 text-center text-sm text-[var(--muted)]">
            Loading sleep analytics...
          </div>
        ) : error ? (
          <div className="panel py-8 text-center text-sm text-red-500">
            {error}
          </div>
        ) : (
          <>
            {/* Analytics Cards */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="panel">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[var(--muted)]">
                    Average Sleep
                  </p>
                  <MoonStar size={19} color="#9285ff" />
                </div>

                <p className="mt-3 text-2xl font-semibold">
                  {formatDuration(analytics.averageDuration)}
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  Across {analytics.recordedDays} recorded days
                </p>
              </div>

              <div className="panel">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[var(--muted)]">
                    Sleep Quality
                  </p>
                  <Star size={19} color="#60a5fa" />
                </div>

                <p className="mt-3 text-2xl font-semibold">
                  {analytics.recordedDays > 0
                    ? `${analytics.averageQuality.toFixed(1)}/5`
                    : "--"}
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  Average quality rating
                </p>
              </div>

              <div className="panel">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[var(--muted)]">
                    Goal Achievement
                  </p>
                  <Target size={19} color="#4bd4a0" />
                </div>

                <p className="mt-3 text-2xl font-semibold">
                  {analytics.recordedDays > 0
                    ? `${Math.round(analytics.goalAchievement)}%`
                    : "--"}
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  {analytics.achievedDays} of{" "}
                  {analytics.recordedDays} recorded days
                </p>
              </div>

              <div className="panel">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[var(--muted)]">
                    Average Bedtime
                  </p>
                  <Activity size={19} color="#f3bd64" />
                </div>

                <p className="mt-3 text-xl font-semibold">
                  {analytics.averageBedtime}
                </p>

                <p className="mt-1 text-xs text-[var(--muted)]">
                  Based on recorded sessions
                </p>
              </div>
            </div>

            {/* Sleep Goal Progress */}

            <div className="panel">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="panel-title">
                    Average Sleep Goal Progress
                  </p>

                  <p className="panel-subtitle">
                    Target: {formatDuration(sleepGoal)} per day
                  </p>
                </div>

                <TrendingUp size={20} color="#4bd4a0" />
              </div>

              <div className="mt-5 h-3 overflow-hidden rounded-full bg-[var(--surface)]">
                <div
                  className="h-full rounded-full bg-[#9285ff] transition-all"
                  style={{
                    width: `${progressPercentage}%`,
                  }}
                />
              </div>

              <div className="mt-2 flex justify-between text-xs text-[var(--muted)]">
                <span>
                  Average: {formatDuration(analytics.averageDuration)}
                </span>

                <span>
                  {Math.round(progressPercentage)}%
                </span>
              </div>
            </div>

            {/* Weekly Sleep Chart */}

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <div className="panel-title">
                    Weekly Sleep Overview
                  </div>

                  <div className="panel-subtitle">
                    Daily sleep duration in hours
                  </div>
                </div>

                <MoonStar size={20} color="#9285ff" />
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.weeklyData}
                    margin={{
                      top: 10,
                      right: 5,
                      left: -20,
                      bottom: 0,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--chart-grid)"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="day"
                      tick={{
                        fill: "var(--muted)",
                        fontSize: 11,
                      }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      domain={[0, 12]}
                      tick={{
                        fill: "var(--muted)",
                        fontSize: 11,
                      }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value) => `${value}h`}
                    />

                    <Tooltip
                      contentStyle={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: 10,
                        color: "var(--foreground)",
                        fontSize: 12,
                      }}
                      formatter={(value) => [
                        `${value} hours`,
                        "Sleep",
                      ]}
                      labelFormatter={(label, payload) => {
                        const item = payload?.[0]?.payload;

                        return item?.date
                          ? formatDate(item.date)
                          : label;
                      }}
                    />

                    <Bar
                      dataKey="hours"
                      fill="#9285ff"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <p className="mt-2 text-xs text-[var(--muted)]">
                Days without a recorded sleep session are shown as zero.
              </p>
            </div>

            {/* Average Wake-up Time */}

            <div className="panel">
              <div className="flex items-center gap-3">
                <Clock3 size={21} color="#60a5fa" />

                <div>
                  <p className="panel-title">
                    Average Wake-up Time
                  </p>

                  <p className="mt-1 text-2xl font-semibold">
                    {analytics.averageWakeTime}
                  </p>

                  <p className="text-xs text-[var(--muted)]">
                    Based on your recorded sleep sessions
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Sleep Form */}

      <SleepForm
        onSaved={handleSaved}
        editingRecord={editingRecord}
        onCancelEdit={() => setEditingRecord(null)}
      />

      {/* Sleep History */}

      <section className="panel">
        <div className="panel-heading">
          <div>
            <div className="panel-title">Sleep History</div>

            <div className="panel-subtitle">
              Your previously recorded sleep sessions
            </div>
          </div>

          <div className="stat-icon">
            <Clock3 size={19} />
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[var(--muted)]">
            Loading your sleep records...
          </p>
        ) : error ? (
          <p className="py-8 text-center text-sm text-red-500">
            {error}
          </p>
        ) : records.length === 0 ? (
          <div className="py-10 text-center">
            <MoonStar
              size={35}
              className="mx-auto mb-3 text-[var(--muted)]"
            />

            <p className="font-medium">
              No sleep records yet
            </p>

            <p className="mt-1 text-sm text-[var(--muted)]">
              Add your first sleep record using the form above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((record) => (
              <div
                key={record.id}
                className="flex flex-col gap-4 rounded-xl border border-[var(--border)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {formatDate(record.sleep_date)}
                  </p>

                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {formatTime(record.bedtime)} –{" "}
                    {formatTime(record.wake_time)}
                  </p>

                  {record.sleep_quality !== null && (
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      Sleep quality: {record.sleep_quality}/5
                    </p>
                  )}

                  {record.notes && (
                    <p className="mt-2 break-words text-sm text-[var(--muted)]">
                      {record.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div>
                    <p className="text-lg font-semibold">
                      {formatDuration(record.duration_minutes)}
                    </p>

                    <p className="text-xs text-[var(--muted)]">
                      Total sleep
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingRecord(record)}
                    title="Edit sleep record"
                    className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted)] transition-colors hover:bg-[var(--surface)]"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(record.id)}
                    title="Delete sleep record"
                    className="rounded-lg border border-[var(--border)] p-2 text-red-500 transition-colors hover:bg-red-500/10"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
