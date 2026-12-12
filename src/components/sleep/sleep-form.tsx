
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Save, MoonStar, X } from "lucide-react";

export interface SleepRecord {
  id: string;
  sleep_date: string;
  bedtime: string;
  wake_time: string;
  duration_minutes: number;
  sleep_quality: number | null;
  notes: string | null;
}

interface SleepFormProps {
  onSaved: () => void;
  editingRecord: SleepRecord | null;
  onCancelEdit: () => void;
}

export default function SleepForm({
  onSaved,
  editingRecord,
  onCancelEdit,
}: SleepFormProps) {
  const [sleepDate, setSleepDate] = useState("");
  const [bedtime, setBedtime] = useState("23:00");
  const [wakeTime, setWakeTime] = useState("07:00");
  const [quality, setQuality] = useState("4");
  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (editingRecord) {
      setSleepDate(editingRecord.sleep_date);

      setBedtime(
        new Date(editingRecord.bedtime).toLocaleTimeString("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
        })
      );

      setWakeTime(
        new Date(editingRecord.wake_time).toLocaleTimeString("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
        })
      );

      setQuality(String(editingRecord.sleep_quality ?? 4));
      setNotes(editingRecord.notes ?? "");
      setError("");
      setSuccess("");
    } else {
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
        setSleepDate(`${year}-${month}-${day}`);
      }

      setBedtime("23:00");
      setWakeTime("07:00");
      setQuality("4");
      setNotes("");
    }
  }, [editingRecord]);

  function calculateDuration() {
    const [bedHour, bedMinute] = bedtime.split(":").map(Number);
    const [wakeHour, wakeMinute] = wakeTime.split(":").map(Number);

    const bedtimeMinutes = bedHour * 60 + bedMinute;
    let wakeMinutes = wakeHour * 60 + wakeMinute;

    if (wakeMinutes <= bedtimeMinutes) {
      wakeMinutes += 24 * 60;
    }

    return wakeMinutes - bedtimeMinutes;
  }

  const duration = calculateDuration();

  function formatDuration(minutes: number) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return `${hours}h ${remainingMinutes}m`;
  }

  function getWakeDate() {
    const [bedHour, bedMinute] = bedtime.split(":").map(Number);
    const [wakeHour, wakeMinute] = wakeTime.split(":").map(Number);

    const bedtimeMinutes = bedHour * 60 + bedMinute;
    const wakeMinutes = wakeHour * 60 + wakeMinute;

    if (wakeMinutes > bedtimeMinutes) {
      return sleepDate;
    }

    const date = new Date(`${sleepDate}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + 1);

    return date.toISOString().slice(0, 10);
  }

  function resetForm() {
    setBedtime("23:00");
    setWakeTime("07:00");
    setQuality("4");
    setNotes("");
    onCancelEdit();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    if (!sleepDate) {
      setError("Please select a sleep date.");
      setSaving(false);
      return;
    }

    if (duration <= 0 || duration > 1440) {
      setError("Please enter valid bedtime and wake-up times.");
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

      const wakeDate = getWakeDate();

      const bedtimeTimestamp = `${sleepDate}T${bedtime}:00+05:30`;
      const wakeTimestamp = `${wakeDate}T${wakeTime}:00+05:30`;

      const { error: saveError } = await supabase
        .from("sleep_records")
        .upsert(
          {
            ...(editingRecord ? { id: editingRecord.id } : {}),
            user_id: user.id,
            sleep_date: sleepDate,
            bedtime: bedtimeTimestamp,
            wake_time: wakeTimestamp,
            sleep_quality: Number(quality),
            notes: notes.trim() || null,
          },
          { onConflict: "user_id,sleep_date" }
        );

      if (saveError) {
        setError(saveError.message);
        return;
      }

      setSuccess(
        editingRecord
          ? "Sleep record updated successfully!"
          : "Sleep record saved successfully!"
      );

      setSaving(false);
      onSaved();
      onCancelEdit();
      return;
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <div>
          <div className="panel-title">
            {editingRecord ? "Edit Sleep Record" : "Log Your Sleep"}
          </div>

          <div className="panel-subtitle">
            Record your sleep and track your consistency
          </div>
        </div>

        <div className="stat-icon">
          <MoonStar size={20} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Sleep Date
          </label>

          <input
            type="date"
            value={sleepDate}
            onChange={(e) => setSleepDate(e.target.value)}
            required
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Sleep Quality
          </label>

          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
          >
            <option value="1">1 - Very Poor</option>
            <option value="2">2 - Poor</option>
            <option value="3">3 - Average</option>
            <option value="4">4 - Good</option>
            <option value="5">5 - Excellent</option>
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Bedtime
          </label>

          <input
            type="time"
            value={bedtime}
            onChange={(e) => setBedtime(e.target.value)}
            required
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Wake-up Time
          </label>

          <input
            type="time"
            value={wakeTime}
            onChange={(e) => setWakeTime(e.target.value)}
            required
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
          />
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="text-sm text-[var(--muted)]">
          Calculated Sleep Duration
        </div>

        <div className="mt-1 text-2xl font-semibold">
          {formatDuration(duration)}
        </div>
      </div>

      <div className="mt-5">
        <label className="mb-2 block text-sm font-medium">
          Notes (Optional)
        </label>

        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How did you sleep? Any interruptions or observations?"
          rows={3}
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--foreground)]"
        />
      </div>

      {error && (
        <p className="mt-4 text-sm text-red-500">{error}</p>
      )}

      {success && (
        <p className="mt-4 text-sm text-green-500">{success}</p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={saving || !sleepDate}
          className="flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <Save size={17} />
          {saving
            ? "Saving..."
            : editingRecord
              ? "Update Sleep Record"
              : "Save Sleep Record"}
        </button>

        {editingRecord && (
          <button
            type="button"
            onClick={resetForm}
            className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-5 py-3 text-sm"
          >
            <X size={17} />
            Cancel Editing
          </button>
        )}
      </div>
    </form>
  );
}
