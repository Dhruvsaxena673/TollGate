import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../lib/api.js";

export default function Setup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [error, setError] = useState("");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/users/register", form);
      navigate("/login");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-800">Create admin account</h1>
        <p className="text-sm text-slate-500">Only works once, for the very first user.</p>
        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <input className="w-full rounded-md border p-2" placeholder="Full name" value={form.fullName} onChange={set("fullName")} required />
        <input className="w-full rounded-md border p-2" type="email" placeholder="Email" value={form.email} onChange={set("email")} required />
        <input className="w-full rounded-md border p-2" type="password" placeholder="Password (min 8 characters)" value={form.password} onChange={set("password")} required />
        <button className="w-full rounded-md bg-indigo-600 p-2 font-medium text-white">Create admin</button>
        <p className="text-center text-xs"><Link to="/login" className="text-indigo-600">Back to sign in</Link></p>
      </form>
    </div>
  );
}