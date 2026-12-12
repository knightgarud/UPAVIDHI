export interface DashboardStats {
  sleepMinutes: number;
  pagesRead: number;
}

export interface DailyProgress {
  sleepMinutes: number;
  readingPages: number;
}

export interface DailyGoals {
  sleepTargetMinutes: number;
  readingTargetPages: number;
}

export interface WeeklyData {
  day: string;
  sleepHours: number;
}

export interface RecentActivity {
  id: string;
  title: string;
  detail: string;
  time: string;
  color: string;
  timestamp: string;
}

export interface DashboardData {
  stats: DashboardStats;
  progress: DailyProgress;
  goals: DailyGoals;
  weeklyData: WeeklyData[];
  activities: RecentActivity[];
}