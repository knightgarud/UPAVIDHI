
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Bookmark,
  Clock,
  FileText,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { createClient } from "@/lib/supabase/client";
import BookForm, {
  type ReadingRecord,
} from "@/components/books/book-form";
import ReadingGoals from "@/components/books/reading-goals";
import ReadingCalendar from "@/components/books/reading-calendar";
import BookLibrary from "@/components/books/book-library";
import { calculateBookAnalytics } from "@/lib/calculations/books";

export default function BooksPage() {
  const supabase = useMemo(() => createClient(), []);

  const [records, setRecords] = useState<ReadingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingRecord, setEditingRecord] =
    useState<ReadingRecord | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [today, setToday] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setRecords([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("reading_sessions")
      .select("*")
      .eq("user_id", user.id)
      .order("reading_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching reading records:", error.message);
    } else {
      setRecords((data ?? []) as ReadingRecord[]);
    }

    setLoading(false);
  }, [supabase]);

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

    setToday(`${values.year}-${values.month}-${values.day}`);
    fetchRecords();
  }, [fetchRecords]);

  const analytics = useMemo(
    () => calculateBookAnalytics(records, today),
    [records, today]
  );

  const handleSaved = async () => {
    setEditingRecord(null);
    setShowForm(false);
    await fetchRecords();
  };

  const handleEdit = (record: ReadingRecord) => {
    setEditingRecord(record);
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this reading session?"
    );

    if (!confirmed) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase
      .from("reading_sessions")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      alert("Unable to delete this reading session.");
      console.error(error.message);
      return;
    }

    await fetchRecords();
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours === 0) return `${remainingMinutes} min`;
    if (remainingMinutes === 0) return `${hours} hr`;

    return `${hours} hr ${remainingMinutes} min`;
  };

  return (
    <div className="space-y-8 pb-10">
      {/* PAGE HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Book Observations
          </h1>

          <p className="mt-1 text-sm text-gray-400">
            Read, reflect, learn and apply something new every day.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingRecord(null);
            setShowForm(!showForm);
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-purple-500"
        >
          <Plus size={18} />
          {showForm ? "Close Form" : "Add Reading Session"}
        </button>
      </div>

      {/* PERSONAL BOOK LIBRARY */}
      <BookLibrary />

      {/* READING ANALYTICS */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">
            Reading Overview
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Your overall reading performance.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Books Tracked</p>
              <BookOpen className="text-purple-400" size={20} />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {analytics.totalBooks}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Unique book titles
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Pages Read</p>
              <FileText className="text-blue-400" size={20} />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {analytics.totalPages}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Total pages completed
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Reading Time</p>
              <Clock className="text-green-400" size={20} />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {formatDuration(analytics.totalMinutes)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Total time invested
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Avg. Pages</p>
              <Bookmark className="text-yellow-400" size={20} />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {analytics.averagePagesPerSession}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Pages per session
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">Sessions</p>
              <Target className="text-pink-400" size={20} />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {analytics.totalSessions}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Reading sessions recorded
            </p>
          </div>
        </div>
      </section>

      {/* WEEKLY READING CHART */}
      <section className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white">
            Weekly Reading Activity
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Pages read over the last seven days.
          </p>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={analytics.weeklyData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#ffffff12"
                vertical={false}
              />

              <XAxis
                dataKey="day"
                stroke="#9ca3af"
                tick={{ fill: "#9ca3af", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                stroke="#9ca3af"
                tick={{ fill: "#9ca3af", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#1f2937",
                  border: "1px solid #374151",
                  borderRadius: "12px",
                  color: "#ffffff",
                }}
                formatter={(value) => [`${value} pages`, "Pages read"]}
              />

              <Bar
                dataKey="pages"
                fill="#8b5cf6"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-white/[0.04] p-4">
            <p className="text-xs text-gray-400">
              Pages this week
            </p>
            <p className="mt-2 text-xl font-semibold text-white">
              {analytics.weeklyData.reduce(
                (total, day) => total + day.pages,
                0
              )}
            </p>
          </div>

          <div className="rounded-xl bg-white/[0.04] p-4">
            <p className="text-xs text-gray-400">
              Sessions this week
            </p>
            <p className="mt-2 text-xl font-semibold text-white">
              {analytics.weeklyData.reduce(
                (total, day) => total + day.sessions,
                0
              )}
            </p>
          </div>

          <div className="rounded-xl bg-white/[0.04] p-4">
            <p className="text-xs text-gray-400">
              Time this week
            </p>
            <p className="mt-2 text-xl font-semibold text-white">
              {formatDuration(
                analytics.weeklyData.reduce(
                  (total, day) => total + day.minutes,
                  0
                )
              )}
            </p>
          </div>
        </div>
      </section>

      {/* READING GOALS */}
      <ReadingGoals records={records} />

      {/* READING CONSISTENCY CALENDAR */}
      <ReadingCalendar records={records} />

      {/* ADD / EDIT READING SESSION */}
      {showForm && (
        <section
          id="reading-form"
          className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6"
        >
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-white">
              {editingRecord
                ? "Edit Reading Session"
                : "Add Reading Session"}
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Record what you read and what you learned.
            </p>
          </div>

          <BookForm
            onSaved={handleSaved}
            editingRecord={editingRecord}
            onCancelEdit={() => {
              setEditingRecord(null);
              setShowForm(false);
            }}
          />
        </section>
      )}

      {/* READING HISTORY */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-white">
            Reading History
          </h2>
          <p className="mt-1 text-sm text-gray-400">
            Your previous reading sessions and observations.
          </p>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-10 text-center">
            <p className="text-sm text-gray-400">
              Loading your reading history...
            </p>
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-10 text-center">
            <BookOpen
              size={36}
              className="mx-auto mb-3 text-purple-400"
            />

            <h3 className="font-semibold text-white">
              No reading sessions yet
            </h3>

            <p className="mt-2 text-sm text-gray-400">
              Start recording your reading journey by adding your
              first session.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {records.map((record) => (
              <article
                key={record.id}
                className="rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      {record.book_title}
                    </h3>

                    {record.author && (
                      <p className="mt-1 text-sm text-gray-400">
                        by {record.author}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-400">
                      <span>{record.reading_date}</span>
                      <span>{record.pages_read} pages</span>

                      {record.reading_duration_minutes != null && (
                        <span>
                          {formatDuration(
                            record.reading_duration_minutes
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <button
                      onClick={() => handleEdit(record)}
                      className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 transition hover:bg-white/10"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(record.id)}
                      className="flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>

                {/* KEY LEARNINGS */}
                {(record.important_thing_1 ||
                  record.important_thing_2 ||
                  record.important_thing_3) && (
                  <div className="mt-5 border-t border-white/10 pt-5">
                    <h4 className="mb-3 text-sm font-semibold text-white">
                      Key Learnings
                    </h4>

                    <div className="space-y-2">
                      {[
                        record.important_thing_1,
                        record.important_thing_2,
                        record.important_thing_3,
                      ]
                        .filter(Boolean)
                        .map((learning, index) => (
                          <div
                            key={index}
                            className="flex gap-3 text-sm text-gray-300"
                          >
                            <span className="text-purple-400">
                              {index + 1}.
                            </span>
                            <p>{learning}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* PERSONAL APPLICATION */}
                {(record.applicable_principle ||
                  record.behaviour_to_improve) && (
                  <div className="mt-5 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
                    {record.applicable_principle && (
                      <div>
                        <h4 className="mb-2 text-sm font-semibold text-purple-300">
                          Principle to Apply
                        </h4>

                        <p className="text-sm leading-relaxed text-gray-300">
                          {record.applicable_principle}
                        </p>
                      </div>
                    )}

                    {record.behaviour_to_improve && (
                      <div>
                        <h4 className="mb-2 text-sm font-semibold text-purple-300">
                          Behaviour to Improve
                        </h4>

                        <p className="text-sm leading-relaxed text-gray-300">
                          {record.behaviour_to_improve}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* ADDITIONAL NOTES */}
                {record.additional_notes && (
                  <div className="mt-5 border-t border-white/10 pt-5">
                    <h4 className="mb-2 text-sm font-semibold text-white">
                      Additional Notes
                    </h4>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-400">
                      {record.additional_notes}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
