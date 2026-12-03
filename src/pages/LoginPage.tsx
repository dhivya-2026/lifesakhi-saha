import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeartHandshake, LogIn, Loader2 } from "lucide-react";
import { supabase, SAHA_APP_CONFIG } from "../lib/supabase";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!supabase) return setError("Supabase not configured.");
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) return setError(err.message);
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-stone-200 p-7 space-y-5">
        <a href={SAHA_APP_CONFIG.websiteUrl} className="text-xs text-stone-500 hover:underline">&larr; LifeSakhi Main Site</a>
        <div className="flex items-center gap-2 text-emerald-700">
          <HeartHandshake className="size-6" />
          <h1 className="text-xl font-bold text-slate-900">Saha Caregiver Login</h1>
        </div>
        {error && <div className="p-3 rounded-xl bg-red-50 text-xs text-red-700">{error}</div>}
        <form onSubmit={handleLogin} className="space-y-3">
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Saha Email" className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm" />
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full h-11 rounded-xl border border-stone-300 px-3 text-sm" />
          <button type="submit" disabled={loading} className="w-full h-11 rounded-xl bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2">
            {loading ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />} Sign In
          </button>
        </form>
        <p className="text-xs text-center text-slate-500">
          New Saha applicant? <Link to="/register" className="text-emerald-700 font-semibold hover:underline">Register Here</Link>
        </p>
      </div>
    </div>
  );
}
