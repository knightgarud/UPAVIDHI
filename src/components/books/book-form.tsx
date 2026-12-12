
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { BookOpen, Save, X } from "lucide-react";

export interface ReadingRecord {
  id: string;
  reading_date: string;
  book_title: string;
  author: string | null;
  pages_read: number;
  start_page: number | null;
  end_page: number | null;
  important_thing_1: string | null;
  important_thing_2: string | null;
  important_thing_3: string | null;
  applicable_principle: string | null;
  behaviour_to_improve: string | null;
  reading_duration_minutes: number;
  additional_notes: string | null;
}

interface BookFormProps {
  onSaved: () => void;
  editingRecord: ReadingRecord | null;
  onCancelEdit: () => void;
}

export default function BookForm({
  onSaved,
  editingRecord,
  onCancelEdit,
}: BookFormProps) {
  const [readingDate, setReadingDate] = useState("");
  const [bookTitle, setBookTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [pagesRead, setPagesRead] = useState("");
  const [startPage, setStartPage] = useState("");
  const [endPage, setEndPage] = useState("");
  const [duration, setDuration] = useState("");

  const [learning1, setLearning1] = useState("");
  const [learning2, setLearning2] = useState("");
  const [learning3, setLearning3] = useState("");
  const [principle, setPrinciple] = useState("");
  const [behaviour, setBehaviour] = useState("");
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Set today's date in IST when adding a new record.
  useEffect(() => {
    if (editingRecord) {
      setReadingDate(editingRecord.reading_date);
      setBookTitle(editingRecord.book_title);
      setAuthor(editingRecord.author ?? "");
      setPagesRead(String(editingRecord.pages_read));
      setStartPage(
        editingRecord.start_page !== null
          ? String(editingRecord.start_page)
          : ""
      );
      setEndPage(
        editingRecord.end_page !== null
          ? String(editingRecord.end_page)
          : ""
      );
      setDuration(String(editingRecord.reading_duration_minutes));
      setLearning1(editingRecord.important_thing_1 ?? "");
      setLearning2(editingRecord.important_thing_2 ?? "");
      setLearning3(editingRecord.important_thing_3 ?? "");
      setPrinciple(editingRecord.applicable_principle ?? "");
      setBehaviour(editingRecord.behaviour_to_improve ?? "");
      setNotes(editingRecord.additional_notes ?? "");
      setError("");
      setSuccess("");
      return;
    }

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
      setReadingDate(`${year}-${month}-${day}`);
    }
  }, [editingRecord]);

  function resetForm() {
    setBookTitle("");
    setAuthor("");
    setPagesRead("");
    setStartPage("");
    setEndPage("");
    setDuration("");
    setLearning1("");
    setLearning2("");
    setLearning3("");
    setPrinciple("");
    setBehaviour("");
    setNotes("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const pageCount = Number(pagesRead);
    const readingMinutes = Number(duration);

    if (!readingDate) {
      setError("Please select a reading date.");
      setSaving(false);
      return;
    }

    if (!Number.isInteger(pageCount) || pageCount <= 0) {
      setError("Please enter a valid number of pages read.");
      setSaving(false);
      return;
    }

    if (!Number.isInteger(readingMinutes) || readingMinutes <= 0) {
      setError("Please enter a valid reading duration.");
      setSaving(false);
      return;
    }

    if (
      (startPage && (!Number.isInteger(Number(startPage)) || Number(startPage) < 0)) ||
      (endPage && (!Number.isInteger(Number(endPage)) || Number(endPage) < 0))
    ) {
      setError("Please enter valid page numbers.");
      setSaving(false);
      return;
    }

    if (
      startPage &&
      endPage &&
      Number(endPage) - Number(startPage) !== pageCount
    ) {
      setError(
        "Pages read must match the difference between starting and ending pages."
      );
      setSaving(false);
      return;
    }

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

      const recordData = {
        reading_date: readingDate,
        book_title: bookTitle.trim(),
        author: author.trim() || null,
        pages_read: pageCount,
        start_page: startPage ? Number(startPage) : null,
        end_page: endPage ? Number(endPage) : null,
        reading_duration_minutes: readingMinutes,
        important_thing_1: learning1.trim() || null,
        important_thing_2: learning2.trim() || null,
        important_thing_3: learning3.trim() || null,
        applicable_principle: principle.trim() || null,
        behaviour_to_improve: behaviour.trim() || null,
        additional_notes: notes.trim() || null,
      };

      const { error: saveError } = editingRecord
        ? await supabase
            .from("reading_sessions")
            .update(recordData)
            .eq("id", editingRecord.id)
            .eq("user_id", user.id)
        : await supabase.from("reading_sessions").insert({
            ...recordData,
            user_id: user.id,
          });

      if (saveError) {
        setError(saveError.message);
        return;
      }

      setSuccess(
        editingRecord
          ? "Reading session updated successfully!"
          : "Reading session saved successfully!"
      );

      if (!editingRecord) {
        resetForm();
      }

      onSaved();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel space-y-6" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <div>
          <div className="panel-title">
            {editingRecord ? "Edit Reading Session" : "Log Reading Session"}
          </div>
          <div className="panel-subtitle">
            {editingRecord
              ? "Update your reading progress and reflections"
              : "Capture what you read and what you learned"}
          </div>
        </div>

        <div className="stat-icon">
          <BookOpen size={20} />
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-semibold">
          01. Book Information
        </h3>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium">
              Book Title *
            </label>
            <input
              type="text"
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="Enter book title"
              required
              maxLength={200}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Author
            </label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author name"
              maxLength={150}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Reading Date *
            </label>
            <input
              type="date"
              value={readingDate}
              onChange={(e) => setReadingDate(e.target.value)}
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-semibold">
          02. Reading Progress
        </h3>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Pages Read *
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={pagesRead}
              onChange={(e) => setPagesRead(e.target.value)}
              placeholder="e.g. 20"
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Reading Duration (minutes) *
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 30"
              required
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Starting Page
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={startPage}
              onChange={(e) => setStartPage(e.target.value)}
              placeholder="e.g. 20"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Ending Page
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={endPage}
              onChange={(e) => setEndPage(e.target.value)}
              placeholder="e.g. 40"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-1 text-sm font-semibold">
          03. Three Important Learnings
        </h3>
        <p className="mb-4 text-xs text-[var(--muted)]">
          Write down the three most valuable things you learned.
        </p>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Learning 1
            </label>
            <textarea
              value={learning1}
              onChange={(e) => setLearning1(e.target.value)}
              placeholder="What is the first important thing you learned?"
              rows={2}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Learning 2
            </label>
            <textarea
              value={learning2}
              onChange={(e) => setLearning2(e.target.value)}
              placeholder="What is the second important thing you learned?"
              rows={2}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Learning 3
            </label>
            <textarea
              value={learning3}
              onChange={(e) => setLearning3(e.target.value)}
              placeholder="What is the third important thing you learned?"
              rows={2}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>
        </div>
      </div>

      <div>
        <h3 className="mb-4 text-sm font-semibold">
          04. Personal Application
        </h3>

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Principle to Apply
            </label>
            <textarea
              value={principle}
              onChange={(e) => setPrinciple(e.target.value)}
              placeholder="Which principle will you apply in your daily life?"
              rows={3}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Behaviour to Improve
            </label>
            <textarea
              value={behaviour}
              onChange={(e) => setBehaviour(e.target.value)}
              placeholder="What behaviour or habit do you want to improve?"
              rows={3}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">
          Additional Notes (Optional)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any additional thoughts or reflections..."
          rows={3}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
        />
      </div>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      {success && (
        <p className="text-sm text-green-500">{success}</p>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving || !readingDate}
          className="flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Save size={17} />
          {saving
            ? "Saving..."
            : editingRecord
              ? "Update Reading Session"
              : "Save Reading Session"}
        </button>

        {editingRecord && (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-3 text-sm font-medium transition-colors hover:bg-[var(--surface)]"
          >
            <X size={17} />
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
