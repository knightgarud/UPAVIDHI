import { createClient } from "@/lib/supabase/client";
import type {
  DashboardData,
  RecentActivity,
  WeeklyData,
} from "@/lib/types/dashboard";

const TIME_ZONE = "Asia/Kolkata";

function getLocalDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getDayBounds(date: string) {
  const start = new Date(`${date}T00:00:00+05:30`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);

  return {
    start: start.toISOString(),
    end: end.toISOString(),
  };
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours}h`;

  return `${hours}h ${remainingMinutes}m`;
}

function formatActivityTime(timestamp: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(timestamp));
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Please log in to view your dashboard.");
  }

  const today = getLocalDate(new Date());

  const weeklyDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T12:00:00+05:30`);
    date.setDate(date.getDate() - (6 - index));
    return getLocalDate(date);
  });

  const [
    goalsResult,
    sleepResult,
    readingResult,
    weeklySleepResult,
    recentSleepResult,
    recentReadingResult,
  ] = await Promise.all([
    supabase
      .from("user_goals")
      .select("sleep_target_minutes, reading_target_pages")
      .eq("user_id", user.id)
      .maybeSingle(),

    supabase
      .from("sleep_records")
      .select("duration_minutes")
      .eq("user_id", user.id)
      .eq("sleep_date", today),

    supabase
      .from("reading_sessions")
      .select("pages_read")
      .eq("user_id", user.id)
      .eq("reading_date", today),

    supabase
      .from("sleep_records")
      .select("sleep_date, duration_minutes")
      .eq("user_id", user.id)
      .gte("sleep_date", weeklyDates[0])
      .lte("sleep_date", today),

    supabase
      .from("sleep_records")
      .select("id, duration_minutes, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),

    supabase
      .from("reading_sessions")
      .select("id, book_title, pages_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const results = [
    goalsResult,
    sleepResult,
    readingResult,
    weeklySleepResult,
    recentSleepResult,
    recentReadingResult,
  ];

  const failedResult = results.find((result) => result.error);

  if (failedResult?.error) {
    throw new Error(failedResult.error.message);
  }

  const goals = goalsResult.data;

  const sleepMinutes = (sleepResult.data ?? []).reduce(
    (total, record) => total + record.duration_minutes,
    0
  );

  const pagesRead = (readingResult.data ?? []).reduce(
    (total, record) => total + record.pages_read,
    0
  );

  const weeklyData: WeeklyData[] = weeklyDates.map((date) => {
    const sleepMinutesForDay = (weeklySleepResult.data ?? [])
      .filter((record) => record.sleep_date === date)
      .reduce(
        (total, record) => total + record.duration_minutes,
        0
      );

    const dateObject = new Date(`${date}T12:00:00+05:30`);

    return {
      day: new Intl.DateTimeFormat("en-IN", {
        weekday: "short",
        timeZone: TIME_ZONE,
      }).format(dateObject),
      sleepHours: Number((sleepMinutesForDay / 60).toFixed(1)),
    };
  });

  const activities: RecentActivity[] = [];

  (recentSleepResult.data ?? []).forEach((record) => {
    activities.push({
      id: `sleep-${record.id}`,
      title: "Sleep recorded",
      detail: formatDuration(record.duration_minutes),
      time: formatActivityTime(record.created_at),
      color: "#9285ff",
      timestamp: record.created_at,
    });
  });

  (recentReadingResult.data ?? []).forEach((record) => {
    activities.push({
      id: `reading-${record.id}`,
      title: "Reading session",
      detail: `${record.book_title} · ${record.pages_read} pages`,
      time: formatActivityTime(record.created_at),
      color: "#60a5fa",
      timestamp: record.created_at,
    });
  });

  activities.sort(
    (a, b) =>
      new Date(b.timestamp).getTime() -
      new Date(a.timestamp).getTime()
  );

  return {
    stats: {
      sleepMinutes,
      pagesRead,
    },

    progress: {
      sleepMinutes,
      readingPages: pagesRead,
    },

    goals: {
      sleepTargetMinutes: goals?.sleep_target_minutes ?? 480,
      readingTargetPages: goals?.reading_target_pages ?? 20,
    },

    weeklyData,

    activities: activities.slice(0, 8),
  };
}