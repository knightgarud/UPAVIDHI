
"use client";

import { useEffect, useMemo, useState } from "react";

interface ReadingRecord {
  reading_date: string;
  pages_read: number;
  reading_duration_minutes: number | null;
}

interface ReadingCalendarProps {
  records: ReadingRecord[];
}

interface DayActivity {
  date: string;
  pages: number;
  sessions: number;
  minutes: number;
}

function getDateString(date: Date) {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function getStreaks(records: ReadingRecord[]) {
  const activeDates = Array.from(
    new Set(records.map((record) => record.reading_date))
  ).sort();

  if (activeDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0 };
  }

  const dateNumbers = activeDates.map((date) => {
    const [year, month, day] = date.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  });

  let longestStreak = 1;
  let runningStreak = 1;

  for (let i = 1; i < dateNumbers.length; i++) {
    const difference =
      (dateNumbers[i] - dateNumbers[i - 1]) / 86400000;

    if (difference === 1) {
      runningStreak++;
    } else {
      runningStreak = 1;
    }

    longestStreak = Math.max(longestStreak, runningStreak);
  }

  const [year, month, day] = activeDates[
    activeDates.length - 1
  ].split("-").map(Number);

  const latestActivity = Date.UTC(year, month - 1, day);

  const today = new Date();
  const todayUTC = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const daysSinceLastActivity =
    (todayUTC - latestActivity) / 86400000;

  let currentStreak = 0;

  if (daysSinceLastActivity <= 1) {
    currentStreak = 1;

    for (let i = dateNumbers.length - 1; i > 0; i--) {
      const difference =
        (dateNumbers[i] - dateNumbers[i - 1]) / 86400000;

      if (difference === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  return {
    currentStreak,
    longestStreak,
    activeDays: activeDates.length,
  };
}

export default function ReadingCalendar({
  records,
}: ReadingCalendarProps) {
  const [today, setToday] = useState("");

  useEffect(() => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value])
    );

    setToday(
      `${values.year}-${values.month}-${values.day}`
    );
  }, []);

  const year = today ? Number(today.slice(0, 4)) : 0;

  const activityByDate = useMemo(() => {
    const activity: Record<string, DayActivity> = {};

    records.forEach((record) => {
      if (!activity[record.reading_date]) {
        activity[record.reading_date] = {
          date: record.reading_date,
          pages: 0,
          sessions: 0,
          minutes: 0,
        };
      }

      activity[record.reading_date].pages += record.pages_read;
      activity[record.reading_date].sessions += 1;
      activity[record.reading_date].minutes +=
        record.reading_duration_minutes ?? 0;
    });

    return activity;
  }, [records]);

  const calendarDays = useMemo(() => {
    if (!year) return [];

    const firstDay = new Date(Date.UTC(year, 0, 1));
    const lastDay = new Date(Date.UTC(year, 11, 31));

    const days: (string | null)[] = [];

    for (let i = 0; i < firstDay.getUTCDay(); i++) {
      days.push(null);
    }

    for (
      let timestamp = firstDay.getTime();
      timestamp <= lastDay.getTime();
      timestamp += 86400000
    ) {
      days.push(getDateString(new Date(timestamp)));
    }

    return days;
  }, [year]);

  const streaks = useMemo(
    () => getStreaks(records),
    [records]
  );

  function getLevel(pages: number) {
    if (pages === 0) return "bg-white/[0.05]";
    if (pages <= 5) return "bg-purple-900";
    if (pages <= 15) return "bg-purple-700";
    if (pages <= 30) return "bg-purple-500";
    return "bg-purple-300";
  }

  const monthLabels = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white">
          Reading Consistency
        </h2>
        <p className="mt-1 text-sm text-gray-400">
          Your daily reading activity throughout {year || "the year"}
        </p>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="rounded-xl bg-white/[0.04] p-3">
          <p className="text-xs text-gray-400">Current streak</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {streaks.currentStreak}
            <span className="ml-1 text-sm font-normal text-gray-400">
              days
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-white/[0.04] p-3">
          <p className="text-xs text-gray-400">Longest streak</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {streaks.longestStreak}
            <span className="ml-1 text-sm font-normal text-gray-400">
              days
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-white/[0.04] p-3">
          <p className="text-xs text-gray-400">Active days</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {streaks.activeDays}
            <span className="ml-1 text-sm font-normal text-gray-400">
              days
            </span>
          </p>
        </div>
      </div>

      <div className="overflow-x-auto pb-3">
        <div className="min-w-[680px]">
          <div className="mb-2 grid grid-cols-12 pl-9 text-xs text-gray-500">
            {monthLabels.map((month) => (
              <span key={month}>{month}</span>
            ))}
          </div>

          <div className="flex gap-2">
            <div className="flex flex-col justify-between py-1 text-[10px] text-gray-500">
              <span>Sun</span>
              <span>Tue</span>
              <span>Thu</span>
              <span>Sat</span>
            </div>

            <div
              className="grid flex-1 grid-flow-col grid-rows-7 gap-[3px]"
              style={{
                gridTemplateColumns: `repeat(${Math.ceil(
                  calendarDays.length / 7
                )}, minmax(0, 1fr))`,
              }}
            >
              {calendarDays.map((date, index) => {
                if (!date) {
                  return (
                    <div key={`empty-${index}`} />
                  );
                }

                const activity = activityByDate[date];
                const pages = activity?.pages ?? 0;

                const tooltip = activity
                  ? `${date}: ${pages} pages, ${activity.sessions} session(s), ${activity.minutes} minutes`
                  : `${date}: No reading activity`;

                return (
                  <div
                    key={date}
                    title={tooltip}
                    className={`aspect-square rounded-[3px] ${getLevel(
                      pages
                    )} ${
                      date === today
                        ? "ring-1 ring-white"
                        : ""
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray-500">
          Hover over a day to see your reading details.
        </p>

        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span>Less</span>
          <span className="h-3 w-3 rounded-sm bg-white/[0.05]" />
          <span className="h-3 w-3 rounded-sm bg-purple-900" />
          <span className="h-3 w-3 rounded-sm bg-purple-700" />
          <span className="h-3 w-3 rounded-sm bg-purple-500" />
          <span className="h-3 w-3 rounded-sm bg-purple-300" />
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
