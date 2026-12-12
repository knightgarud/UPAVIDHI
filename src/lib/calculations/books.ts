
export interface BookReadingRecord {
  id: string;
  reading_date: string;
  book_title: string;
  pages_read: number;
  reading_duration_minutes: number | null;
}

export interface WeeklyReadingData {
  day: string;
  date: string;
  pages: number;
  sessions: number;
  minutes: number;
}

export interface BookAnalytics {
  totalBooks: number;
  totalPages: number;
  totalMinutes: number;
  averagePagesPerSession: number;
  totalSessions: number;
  weeklyData: WeeklyReadingData[];
}

function getLastSevenDates(today: string): string[] {
  if (!today) return [];

  const [year, month, day] = today.split("-").map(Number);

  const todayUTC = new Date(
    Date.UTC(year, month - 1, day)
  );

  const dates: string[] = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(todayUTC);
    date.setUTCDate(date.getUTCDate() - i);

    dates.push(
      `${date.getUTCFullYear()}-${String(
        date.getUTCMonth() + 1
      ).padStart(2, "0")}-${String(
        date.getUTCDate()
      ).padStart(2, "0")}`
    );
  }

  return dates;
}

export function calculateBookAnalytics(
  records: BookReadingRecord[],
  today: string
): BookAnalytics {
  const totalBooks = new Set(
    records
      .map((record) => record.book_title.trim().toLowerCase())
      .filter(Boolean)
  ).size;

  const totalPages = records.reduce(
    (total, record) => total + record.pages_read,
    0
  );

  const totalMinutes = records.reduce(
    (total, record) =>
      total + (record.reading_duration_minutes ?? 0),
    0
  );

  const totalSessions = records.length;

  const averagePagesPerSession =
    totalSessions > 0
      ? Math.round((totalPages / totalSessions) * 10) / 10
      : 0;

  const lastSevenDates = getLastSevenDates(today);

  const weeklyData: WeeklyReadingData[] = lastSevenDates.map(
    (date) => {
      const dailyRecords = records.filter(
        (record) => record.reading_date === date
      );

      return {
        date,
        day: new Date(`${date}T12:00:00Z`).toLocaleDateString(
          "en-US",
          {
            weekday: "short",
            timeZone: "UTC",
          }
        ),
        pages: dailyRecords.reduce(
          (total, record) => total + record.pages_read,
          0
        ),
        sessions: dailyRecords.length,
        minutes: dailyRecords.reduce(
          (total, record) =>
            total + (record.reading_duration_minutes ?? 0),
          0
        ),
      };
    }
  );

  return {
    totalBooks,
    totalPages,
    totalMinutes,
    averagePagesPerSession,
    totalSessions,
    weeklyData,
  };
}
