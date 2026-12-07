import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { PasswordInput } from "../components/PasswordInput";

export function RegisterPage() {
  const [form, setForm] = useState({ fullName: "", phone: "", city: "Bengaluru", email: "", password: "", qualifications: "" });
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!supabase) return setError("Supabase not configured.");
    const { error: err } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { full_name: form.fullName, phone: form.phone, city: form.city, qualifications: form.qualifications } },
    });
    if (err) return setError(err.message);
    setDone(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-stone-200 p-7 space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Saha Onboarding Registration</h1>
        {error && <div className="p-3 rounded-xl bg-red-50 text-xs text-red-700">{error}</div>}
        {done ? (
          <div className="p-4 rounded-xl bg-emerald-50 text-xs text-emerald-800 space-y-2">
            <p>Application submitted! Verification is required before receiving assignments.</p>
            <Link to="/login" className="font-semibold underline">Proceed to Login</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name *" className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm" />
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Mobile *" className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm" />
            <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Preferred City *" className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm" />
            <input required value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} placeholder="Qualifications / Nursing Cert *" className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm" />
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email *" className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm" />
            <PasswordInput required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password (min 8 chars) *" />
            <button type="submit" className="w-full h-11 rounded-xl bg-emerald-700 text-white font-semibold text-sm">Submit Saha Application</button>
          </form>
        )}
      </div>
    </div>
  );
}
