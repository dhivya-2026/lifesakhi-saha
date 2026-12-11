import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, HeartHandshake, Loader2 } from "lucide-react";
import { SAHA_APP_CONFIG, supabase } from "../lib/supabase";
import { PasswordInput } from "../components/PasswordInput";

export function RegisterPage() {
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    city: "Bengaluru",
    email: "",
    password: "",
    qualifications: "GDA / Elderly Care",
  });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!supabase) return setError("Registration service unavailable.");
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.fullName,
            phone: form.phone,
            city: form.city,
            qualifications: form.qualifications,
          },
        },
      });
      if (err) return setError(err.message);
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E8E2D9] p-7 space-y-5 shadow-sm">
        <a href={SAHA_APP_CONFIG.websiteUrl} className="text-xs text-[#5B6864] hover:underline">
          &larr; Visit LifeSakhi
        </a>
        <div className="flex items-center gap-2 text-[#1F4E46]">
          <HeartHandshake className="size-6" />
          <h1 className="font-display text-xl font-bold text-[#1F2B28]">
            LifeSakhi | Become a Saha
          </h1>
        </div>
        <p className="text-xs text-[#5B6864]">
          Apply to join our verified women-led support workforce across South India. Admin verification is completed before receiving assignments.
        </p>
        {error && <div className="p-3 rounded-xl bg-red-50 text-xs text-red-700">{error}</div>}
        {done ? (
          <div className="p-5 rounded-2xl bg-[#E8F1EE] text-xs text-[#1F4E46] space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="size-5" /> Saha Application Submitted
            </div>
            <p>
              Verify your email, sign in to upload your identity and qualification certificates, and complete your onboarding profile.
            </p>
            <Link to="/login" className="inline-block font-semibold text-[#C46A4E] underline">
              Proceed to Saha Login &rarr;
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name *" className="w-full h-11 rounded-xl border border-[#D8CFC4] px-3.5 text-sm" />
            <div className="grid grid-cols-2 gap-2.5">
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Mobile *" className="h-11 rounded-xl border border-[#D8CFC4] px-3.5 text-sm" />
              <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="h-11 rounded-xl border border-[#D8CFC4] px-3 text-sm bg-white">
                <option>Bengaluru</option><option>Chennai</option><option>Hyderabad</option><option>Coimbatore</option>
              </select>
            </div>
            <select value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} className="w-full h-11 rounded-xl border border-[#D8CFC4] px-3 text-sm bg-white">
              <option value="GDA / Elderly Care">GDA / Elderly Care Companion</option>
              <option value="Hospital Bedside Attendant">Hospital Bedside Attendant</option>
              <option value="Postnatal & Newborn Support">Postnatal &amp; Newborn Support</option>
              <option value="GNM Registered Nurse">GNM Registered Nurse</option>
              <option value="B.Sc Nursing">B.Sc Nursing</option>
            </select>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email *" className="w-full h-11 rounded-xl border border-[#D8CFC4] px-3.5 text-sm" />
            <PasswordInput required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password (min 8 chars) *" />
            <button type="submit" disabled={loading} className="w-full h-11 rounded-full bg-[#1F4E46] hover:bg-[#173d36] text-white font-semibold text-sm flex items-center justify-center gap-2">
              {loading ? <Loader2 className="size-4 animate-spin" /> : null} Submit Saha Application
            </button>
          </form>
        )}
        <div className="text-xs text-center pt-2 border-t border-[#EDE0D4]">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-[#1F4E46] hover:underline">
            Sign In &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
