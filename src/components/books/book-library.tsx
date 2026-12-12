
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  BookPlus,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type BookStatus =
  | "want_to_read"
  | "currently_reading"
  | "completed"
  | "on_hold";

interface LibraryBook {
  id: string;
  title: string;
  author: string | null;
  genre: string | null;
  description: string | null;
  total_pages: number | null;
  current_page: number;
  status: BookStatus;
  started_on: string | null;
  completed_on: string | null;
  created_at: string;
}

const statusOptions: {
  value: BookStatus;
  label: string;
}[] = [
  { value: "want_to_read", label: "Want to Read" },
  { value: "currently_reading", label: "Currently Reading" },
  { value: "completed", label: "Completed" },
  { value: "on_hold", label: "On Hold" },
];

const statusStyles: Record<BookStatus, string> = {
  want_to_read: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  currently_reading:
    "bg-purple-500/10 text-purple-400 border-purple-500/20",
  completed:
    "bg-green-500/10 text-green-400 border-green-500/20",
  on_hold:
    "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
};

const emptyForm = {
  title: "",
  author: "",
  genre: "",
  description: "",
  total_pages: "",
  current_page: "0",
  status: "want_to_read" as BookStatus,
  started_on: "",
  completed_on: "",
};

export default function BookLibrary() {
  const supabase = useMemo(() => createClient(), []);

  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] =
    useState<LibraryBook | null>(null);
  const [activeFilter, setActiveFilter] = useState<
    "all" | BookStatus
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(emptyForm);

  const fetchBooks = useCallback(async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setBooks([]);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("user_books")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading book library:", error.message);
      setErrorMessage("Unable to load your book library.");
    } else {
      setBooks((data ?? []) as LibraryBook[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingBook(null);
    setShowForm(false);
    setErrorMessage("");
  };

  const handleEdit = (book: LibraryBook) => {
    setEditingBook(book);

    setForm({
      title: book.title,
      author: book.author ?? "",
      genre: book.genre ?? "",
      description: book.description ?? "",
      total_pages: book.total_pages?.toString() ?? "",
      current_page: book.current_page.toString(),
      status: book.status,
      started_on: book.started_on ?? "",
      completed_on: book.completed_on ?? "",
    });

    setShowForm(true);
    setErrorMessage("");

    document.getElementById("book-library-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage("");

    const title = form.title.trim();
    const totalPages = form.total_pages
      ? Number(form.total_pages)
      : null;
    let currentPage = Number(form.current_page);

    if (!title) {
      setErrorMessage("Please enter the book title.");
      return;
    }

    if (
      (totalPages !== null &&
        (!Number.isInteger(totalPages) || totalPages <= 0)) ||
      !Number.isInteger(currentPage) ||
      currentPage < 0
    ) {
      setErrorMessage("Please enter valid page numbers.");
      return;
    }

    if (totalPages !== null && currentPage > totalPages) {
      setErrorMessage(
        "Current page cannot exceed the total number of pages."
      );
      return;
    }

    if (form.status === "completed" && totalPages !== null) {
      currentPage = totalPages;
    }

    if (
      form.status === "completed" &&
      totalPages === null
    ) {
      setErrorMessage(
        "Enter the total page count before marking this book as completed."
      );
      return;
    }

    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setErrorMessage("Please log in to manage your library.");
      setSaving(false);
      return;
    }

    const payload = {
      title,
      author: form.author.trim() || null,
      genre: form.genre.trim() || null,
      description: form.description.trim() || null,
      total_pages: totalPages,
      current_page: currentPage,
      status: form.status,
      started_on: form.started_on || null,
      completed_on:
        form.status === "completed"
          ? form.completed_on || new Date().toLocaleDateString("en-CA", {
              timeZone: "Asia/Kolkata",
            })
          : null,
    };

    let error;

    if (editingBook) {
      const result = await supabase
        .from("user_books")
        .update(payload)
        .eq("id", editingBook.id)
        .eq("user_id", user.id);

      error = result.error;
    } else {
      const result = await supabase
        .from("user_books")
        .insert({
          ...payload,
          user_id: user.id,
        });

      error = result.error;
    }

    if (error) {
      console.error("Error saving book:", error.message);

      setErrorMessage(
        error.code === "23505"
          ? "This book title is already in your library."
          : error.message
      );

      setSaving(false);
      return;
    }

    resetForm();
    await fetchBooks();
    setSaving(false);
  };

  const handleDelete = async (book: LibraryBook) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${book.title}" from your library?`
    );

    if (!confirmed) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { error } = await supabase
      .from("user_books")
      .delete()
      .eq("id", book.id)
      .eq("user_id", user.id);

    if (error) {
      alert("Unable to delete this book.");
      console.error(error.message);
      return;
    }

    await fetchBooks();
  };

  const handleStatusChange = async (
    book: LibraryBook,
    newStatus: BookStatus
  ) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const updates: {
      status: BookStatus;
      current_page?: number;
      completed_on?: string | null;
    } = {
      status: newStatus,
    };

    if (newStatus === "completed") {
      if (!book.total_pages) {
        alert(
          "Please edit this book and add its total page count before marking it as completed."
        );
        return;
      }

      updates.current_page = book.total_pages;
      updates.completed_on = new Date().toLocaleDateString(
        "en-CA",
        { timeZone: "Asia/Kolkata" }
      );
    } else {
      updates.completed_on = null;
    }

    const { error } = await supabase
      .from("user_books")
      .update(updates)
      .eq("id", book.id)
      .eq("user_id", user.id);

    if (error) {
      alert("Unable to update book status.");
      console.error(error.message);
      return;
    }

    await fetchBooks();
  };

  const filteredBooks = books.filter((book) => {
    const matchesFilter =
      activeFilter === "all" || book.status === activeFilter;

    const query = searchQuery.toLowerCase();

    const matchesSearch =
      book.title.toLowerCase().includes(query) ||
      (book.author ?? "").toLowerCase().includes(query) ||
      (book.genre ?? "").toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const counts = {
    all: books.length,
    want_to_read: books.filter(
      (book) => book.status === "want_to_read"
    ).length,
    currently_reading: books.filter(
      (book) => book.status === "currently_reading"
    ).length,
    completed: books.filter(
      (book) => book.status === "completed"
    ).length,
    on_hold: books.filter(
      (book) => book.status === "on_hold"
    ).length,
  };

  const progressPercentage = (book: LibraryBook) => {
    if (!book.total_pages || book.total_pages <= 0) return 0;

    return Math.min(
      100,
      Math.round((book.current_page / book.total_pages) * 100)
    );
  };

  return (
    <section className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="text-purple-400" size={22} />
            <h2 className="text-xl font-semibold text-white">
              My Book Library
            </h2>
          </div>

          <p className="mt-1 text-sm text-gray-400">
            Organise your books and track your reading journey.
          </p>
        </div>

        <button
          onClick={() => {
            if (showForm && !editingBook) {
              resetForm();
            } else {
              setEditingBook(null);
              setForm(emptyForm);
              setShowForm(true);
              setErrorMessage("");
            }
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-purple-500"
        >
          <Plus size={18} />
          Add a Book
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
          <p className="text-xs text-gray-400">Total Books</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {counts.all}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
          <p className="text-xs text-gray-400">Currently Reading</p>
          <p className="mt-2 text-2xl font-bold text-purple-400">
            {counts.currently_reading}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
          <p className="text-xs text-gray-400">Completed</p>
          <p className="mt-2 text-2xl font-bold text-green-400">
            {counts.completed}
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#111827] p-4">
          <p className="text-xs text-gray-400">Want to Read</p>
          <p className="mt-2 text-2xl font-bold text-blue-400">
            {counts.want_to_read}
          </p>
        </div>
      </div>

      {/* ADD / EDIT FORM */}
      {showForm && (
        <div
          id="book-library-form"
          className="scroll-mt-6 rounded-2xl border border-white/10 bg-[#111827] p-5 sm:p-6"
        >
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">
                {editingBook ? "Edit Book" : "Add a New Book"}
              </h3>
              <p className="mt-1 text-sm text-gray-400">
                Enter the details of your book.
              </p>
            </div>

            <button
              onClick={resetForm}
              type="button"
              className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Close form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Book Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="e.g. Atomic Habits"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Author
                </label>
                <input
                  value={form.author}
                  onChange={(event) =>
                    setForm({ ...form, author: event.target.value })
                  }
                  placeholder="e.g. James Clear"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Genre
                </label>
                <input
                  value={form.genre}
                  onChange={(event) =>
                    setForm({ ...form, genre: event.target.value })
                  }
                  placeholder="e.g. Self Development"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Reading Status
                </label>
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as BookStatus,
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Total Pages
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.total_pages}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      total_pages: event.target.value,
                    })
                  }
                  placeholder="e.g. 320"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Current Page
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.current_page}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      current_page: event.target.value,
                    })
                  }
                  placeholder="e.g. 45"
                  className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Started On
                </label>
                <input
                  type="date"
                  value={form.started_on}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      started_on: event.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />
              </div>

              {form.status === "completed" && (
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Completed On
                  </label>
                  <input
                    type="date"
                    value={form.completed_on}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        completed_on: event.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Description / Notes
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
                placeholder="What is this book about? Why do you want to read it?"
                className="w-full resize-y rounded-xl border border-white/10 bg-[#0b1220] px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
              />
            </div>

            {errorMessage && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {errorMessage}
              </p>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle2 size={17} />
                {saving
                  ? "Saving..."
                  : editingBook
                    ? "Update Book"
                    : "Save Book"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FILTERS AND SEARCH */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { value: "all", label: "All Books" },
            ...statusOptions,
          ].map((option) => {
            const selected = activeFilter === option.value;
            const count =
              counts[option.value as keyof typeof counts];

            return (
              <button
                key={option.value}
                onClick={() =>
                  setActiveFilter(option.value as "all" | BookStatus)
                }
                className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                  selected
                    ? "border-purple-500 bg-purple-500/15 text-purple-300"
                    : "border-white/10 bg-[#111827] text-gray-400 hover:bg-white/5"
                }`}
              >
                {option.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by title, author or genre..."
            className="w-full rounded-xl border border-white/10 bg-[#111827] py-3 pl-11 pr-4 text-sm text-white outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {/* BOOK COLLECTION */}
      {loading ? (
        <div className="rounded-2xl border border-white/10 bg-[#111827] p-10 text-center text-sm text-gray-400">
          Loading your library...
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#111827] p-10 text-center">
          <BookPlus
            size={38}
            className="mx-auto mb-3 text-purple-400"
          />

          <h3 className="font-semibold text-white">
            {books.length === 0
              ? "Your library is empty"
              : "No matching books found"}
          </h3>

          <p className="mt-2 text-sm text-gray-400">
            {books.length === 0
              ? "Add your first book to start building your personal library."
              : "Try changing the filter or search term."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredBooks.map((book) => {
            const progress = progressPercentage(book);

            return (
              <article
                key={book.id}
                className="rounded-2xl border border-white/10 bg-[#111827] p-5 transition hover:border-purple-500/30"
              >
                <div className="flex gap-4">
                  <div className="flex h-16 w-14 shrink-0 items-center justify-center rounded-lg bg-purple-500/10">
                    <BookOpen
                      size={28}
                      className="text-purple-400"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="break-words font-semibold text-white">
                          {book.title}
                        </h3>

                        {book.author && (
                          <p className="mt-1 text-sm text-gray-400">
                            {book.author}
                          </p>
                        )}
                      </div>

                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${
                          statusStyles[book.status]
                        }`}
                      >
                        {
                          statusOptions.find(
                            (option) => option.value === book.status
                          )?.label
                        }
                      </span>
                    </div>

                    {book.genre && (
                      <p className="mt-2 text-xs text-purple-300">
                        {book.genre}
                      </p>
                    )}
                  </div>
                </div>

                {/* PROGRESS */}
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="text-gray-400">
                      Reading Progress
                    </span>

                    <span className="font-semibold text-white">
                      {book.total_pages
                        ? `${progress}%`
                        : "Page count not added"}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-600 to-purple-400 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    {book.total_pages
                      ? `${book.current_page} of ${book.total_pages} pages`
                      : `${book.current_page} pages recorded`}
                  </p>
                </div>

                {/* DESCRIPTION */}
                {book.description && (
                  <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-gray-400">
                    {book.description}
                  </p>
                )}

                {/* QUICK STATUS CHANGE */}
                <div className="mt-4">
                  <label className="mb-2 block text-xs text-gray-500">
                    Update reading status
                  </label>

                  <select
                    value={book.status}
                    onChange={(event) =>
                      handleStatusChange(
                        book,
                        event.target.value as BookStatus
                      )
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0b1220] px-3 py-2 text-xs text-gray-300 outline-none focus:border-purple-500"
                  >
                    {statusOptions.map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ACTIONS */}
                <div className="mt-4 flex justify-end gap-2 border-t border-white/10 pt-4">
                  <button
                    onClick={() => handleEdit(book)}
                    className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/5"
                  >
                    <Pencil size={14} />
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(book)}
                    className="flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-400 transition hover:bg-red-500/10"
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
