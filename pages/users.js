
import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  mobile: "",
  password: ""
};

export default function Users() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // NOTIFICATION
  function notify(message) {
    setToast(message);
    setTimeout(() => setToast(""), 3000);
  }

  // GET USERS
  async function loadUsers() {
    try {
      const res = await fetch("/api/users");
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Unable to load users");
      }

      setUsers(json.data);
    } catch (error) {
      notify(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  // ADD AND UPDATE USER
  async function handleSubmit(e) {
    e.preventDefault();

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.mobile.trim() ||
      (!editingId && !form.password)
    ) {
      notify("Please fill all required fields");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      notify("Enter a valid email address");
      return;
    }

    if (!/^\d{10}$/.test(form.mobile)) {
      notify("Enter a valid 10-digit mobile number");
      return;
    }

    // PASSWORD VALIDATION
    if (
      form.password &&
      !/^(?=.*[A-Za-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])\S{8,}$/.test(form.password)
    ) {
      notify(
        "At least 8 characters, including a letter, number and special character."
      );
      return;
    }

    setSaving(true);

    try {
      const url = editingId
        ? `/api/users/${editingId}`
        : "/api/users";

      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Operation failed");
      }

      notify(json.message);

      setForm(EMPTY_FORM);
      setEditingId(null);
      setShowPassword(false);

      await loadUsers();

    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  }

  // EDIT USER
  function handleEdit(user) {
    setEditingId(user._id);

    setForm({
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      password: ""
    });

    setShowPassword(false);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // DELETE USER
  async function handleDelete() {
    try {
      const res = await fetch(
        `/api/users/${deleteTarget._id}`,
        { method: "DELETE" }
      );

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Delete failed");
      }

      notify(json.message);
      setDeleteTarget(null);

      if (editingId === deleteTarget._id) {
        resetForm();
      }

      await loadUsers();

    } catch (error) {
      notify(error.message);
    }
  }

  // RESET FORM
  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowPassword(false);
  }

  // SEARCH USERS
  const filteredUsers = users.filter(user =>
    [user.fullName, user.email, user.mobile]
      .some(value =>
        String(value || "")
          .toLowerCase()
          .includes(search.toLowerCase())
      )
  );

  // NEW USERS TODAY
  const newToday = users.filter(user =>
    user.createdAt &&
    new Date(user.createdAt).toDateString() ===
    new Date().toDateString()
  ).length;

  return (
    <>
      <Head>
        <title>Users | Management Dashboard</title>
      </Head>

      <main className="min-h-screen bg-[#f4f6fc] px-3 py-5 sm:px-6 sm:py-8 lg:px-10">

        <div className="mx-auto w-full max-w-7xl">

          {/* HEADER */}
          <header className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 p-5 text-white shadow-xl sm:mb-8 sm:p-8">

            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">

              <div>
                <Link
                  href="/dashboard"
                  className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-indigo-200 transition hover:text-white sm:mb-5"
                >
                  ← Back to dashboard
                </Link>

                <div className="mb-3 flex items-center gap-3">

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl sm:h-12 sm:w-12 sm:text-2xl">
                    👥
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">
                      Management
                    </p>

                    <h1 className="text-2xl font-extrabold sm:text-4xl">
                      Users
                    </h1>
                  </div>

                </div>

                <p className="max-w-lg text-sm leading-6 text-indigo-100 sm:text-base">
                  Add, edit and manage all your users in one place.
                </p>
              </div>

              {/* STATISTICS */}
              <div className="grid grid-cols-2 gap-2.5 sm:min-w-[300px] sm:gap-3">

                <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm sm:p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-indigo-100">
                      Total Users
                    </span>
                    <span>👤</span>
                  </div>

                  <p className="text-2xl font-bold sm:text-3xl">
                    {users.length}
                  </p>

                  <p className="mt-1 text-xs text-indigo-200">
                    Registered users
                  </p>
                </div>

                <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm sm:p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-indigo-100">
                      New Today
                    </span>
                    <span>✨</span>
                  </div>

                  <p className="text-2xl font-bold sm:text-3xl">
                    {newToday}
                  </p>

                  <p className="mt-1 text-xs text-indigo-200">
                    Today&apos;s registrations
                  </p>
                </div>

              </div>
            </div>
          </header>

          {/* ADD / EDIT USER FORM */}
          <section className="mb-6 overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-xl shadow-indigo-100/50 sm:mb-8">

            <div className="border-b border-indigo-100 bg-gradient-to-r from-indigo-50 to-purple-50 px-5 py-5 sm:px-8 sm:py-6">

              <div className="flex items-center gap-3.5 sm:gap-4">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 text-xl text-white shadow-lg sm:h-14 sm:w-14 sm:text-2xl">
                  {editingId ? "✏️" : "＋"}
                </div>

                <div>
                  <h2 className="text-lg font-extrabold text-slate-800 sm:text-xl">
                    {editingId ? "Edit User Details" : "Add a New User"}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    Enter the user information below
                  </p>
                </div>

              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-5 sm:p-8"
            >

              <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">

                {/* FULL NAME */}
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Full Name <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="text"
                    placeholder="Enter full name"
                    value={form.fullName}
                    onChange={e =>
                      setForm({
                        ...form,
                        fullName: e.target.value
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-base placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 sm:text-sm"
                    required
                  />
                </div>

                {/* EMAIL */}
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Email Address <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="email"
                    placeholder="Enter email address"
                    value={form.email}
                    onChange={e =>
                      setForm({
                        ...form,
                        email: e.target.value
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-base placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 sm:text-sm"
                    required
                  />
                </div>

                {/* MOBILE */}
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>

                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="Enter mobile number"
                    value={form.mobile}
                    onChange={e =>
                      setForm({
                        ...form,
                        mobile: e.target.value.replace(/\D/g, "")
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-base placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100 sm:text-sm"
                    required
                  />
                </div>

                {/* PASSWORD */}
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Password <span className="text-red-500">*</span>
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder={
                        editingId
                          ? "Leave blank to keep existing password"
                          : "Enter your password"
                      }
                      value={form.password}
                      onChange={e =>
                        setForm({
                          ...form,
                          password: e.target.value
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 pr-12 text-base placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 sm:text-sm"
                      required={!editingId}
                      minLength={8}
                      pattern="(?=.*[A-Za-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])\S{8,}"
                      title="At least 8 characters, including a letter, number and special character."
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-slate-800"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 3l18 18" />
                          <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                          <path d="M9.9 5.2A11 11 0 0112 5c5 0 9 7 9 7a15 15 0 01-3 3.8" />
                          <path d="M6.2 6.2C3.5 8 2 12 2 12s4 7 10 7a10 10 0 004-.8" />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-500">
                    At least 8 characters, including a letter, number and special character.
                  </p>

                  {editingId && (
                    <p className="mt-1.5 text-xs text-slate-400">
                      Leave blank to keep the existing password.
                    </p>
                  )}
                </div>

              </div>

              {/* FORM BUTTONS */}
              <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-6 sm:flex-row">

                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl border border-slate-300 bg-white px-7 py-3 font-semibold text-slate-600 transition hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-9 py-3 font-bold text-white shadow-lg shadow-indigo-200 transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update User"
                      : "＋ Add User"}
                </button>

              </div>
            </form>
          </section>

          {/* ALL USERS TABLE */}
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">

            {/* TABLE HEADER */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/50 p-5 sm:flex-row sm:items-center sm:gap-5 sm:px-8 sm:py-6">

              <div>
                <h2 className="text-xl font-extrabold text-slate-800">
                  All Users
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {filteredUsers.length} users found
                </p>
              </div>

              {/* SEARCH */}
              <div className="relative w-full sm:max-w-sm">

                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  🔍
                </span>

                <input
                  type="text"
                  placeholder="Search users..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-base placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 sm:text-sm"
                />
              </div>

            </div>

            {/* USERS LIST / TABLE */}
            {loading ? (
              <div className="px-5 py-12 text-center text-sm text-slate-400">
                <div className="flex flex-col items-center gap-3">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600"></div>
                  Loading users...
                </div>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="px-5 py-14 text-center text-slate-400">
                <div className="flex flex-col items-center">
                  <span className="mb-3 text-4xl">👥</span>

                  <p className="font-semibold text-slate-600">
                    No users found
                  </p>

                  <p className="mt-1 text-xs">
                    Add a new user or try another search.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* MOBILE CARD VIEW */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {filteredUsers.map((user, index) => (
                    <div key={user._id} className="space-y-4 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 font-bold text-white shadow-sm">
                            {(user.fullName || "U")
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-800">
                              {user.fullName}
                            </p>
                            <p className="mt-0.5 break-all text-xs text-slate-500">
                              {user.email}
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                          #{index + 1}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                        <div>
                          <p className="font-medium text-slate-400">Mobile</p>
                          <p className="mt-1 font-semibold text-slate-700">
                            {user.mobile}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-400">Password</p>
                          <p className="mt-1 truncate font-mono tracking-widest text-slate-600">
                            {user.password || "••••••••"}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(user)}
                          className="flex-1 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-600 hover:text-white"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(user)}
                          className="flex-1 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-500 transition hover:bg-red-500 hover:text-white"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* DESKTOP TABLE VIEW */}
                <div className="hidden w-full overflow-x-auto md:block">

                  <table className="w-full min-w-[850px] text-left text-sm">

                    <thead>
                      <tr className="bg-slate-900 text-xs uppercase tracking-wider text-white">

                        <th className="px-5 py-5">#</th>
                        <th className="px-5 py-5">Full Name</th>
                        <th className="px-5 py-5">Email Address</th>
                        <th className="px-5 py-5">Mobile Number</th>
                        <th className="px-5 py-5">Password</th>
                        <th className="px-5 py-5 text-right">Actions</th>

                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((user, index) => (
                        <tr
                          key={user._id}
                          className="transition hover:bg-indigo-50/70"
                        >

                          <td className="px-5 py-5 font-semibold text-slate-400">
                            {index + 1}
                          </td>

                          <td className="px-5 py-5">
                            <div className="flex items-center gap-3">

                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 font-bold text-white shadow-sm">
                                {(user.fullName || "U")
                                  .charAt(0)
                                  .toUpperCase()}
                              </div>

                              <span className="font-bold text-slate-800">
                                {user.fullName}
                              </span>

                            </div>
                          </td>

                          <td className="px-5 py-5 text-slate-600">
                            {user.email}
                          </td>

                          <td className="px-5 py-5 text-slate-600">
                            {user.mobile}
                          </td>

                          <td className="px-5 py-5">
                            <span className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs tracking-widest text-slate-500">
                              {user.password || "••••••••"}
                            </span>
                          </td>

                          <td className="px-5 py-5">
                            <div className="flex justify-end gap-2">

                              {/* EDIT */}
                              <button
                                type="button"
                                onClick={() => handleEdit(user)}
                                className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 font-semibold text-indigo-600 transition hover:bg-indigo-600 hover:text-white"
                                title="Edit"
                              >
                                ✏️ Edit
                              </button>

                              {/* DELETE */}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(user)}
                                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 font-semibold text-red-500 transition hover:bg-red-500 hover:text-white"
                                title="Delete"
                              >
                                🗑️ Delete
                              </button>

                            </div>
                          </td>

                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {/* TABLE FOOTER */}
            <div className="border-t border-slate-100 bg-slate-50 px-6 py-4 text-xs text-slate-500">
              Showing {filteredUsers.length} of {users.length} users
            </div>

          </section>

          <footer className="py-6 text-center text-xs text-slate-400">
            User Management Dashboard
          </footer>

        </div>

        {/* DELETE CONFIRMATION MODAL */}
        {deleteTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-sm">

            <div className="w-full max-w-md rounded-3xl border border-white/50 bg-white p-6 shadow-2xl sm:p-8">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-3xl">
                🗑️
              </div>

              <h3 className="text-center text-xl font-bold text-slate-800">
                Delete User?
              </h3>

              <p className="mt-3 text-center text-sm leading-6 text-slate-500">
                Are you sure you want to delete{" "}
                <span className="font-bold text-slate-800">
                  {deleteTarget.fullName}
                </span>
                ? This action cannot be undone.
              </p>

              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">

                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex-1 rounded-xl bg-red-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-red-100 transition hover:bg-red-600"
                >
                  Yes, Delete
                </button>

              </div>
            </div>
          </div>
        )}

        {/* TOAST MESSAGE */}
        {toast && (
          <div className="fixed bottom-5 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-slate-700 bg-slate-900 px-5 py-4 text-center text-sm font-medium text-white shadow-2xl sm:bottom-8">
            <span className="mr-2">●</span>
            {toast}
          </div>
        )}

      </main>
    </>
  );
}




