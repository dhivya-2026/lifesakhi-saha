import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, MapPin, ShieldAlert, Wallet, LogOut, Calendar } from "lucide-react";
import { supabase } from "../lib/supabase";

export function canAcceptOperationalShifts(verificationStatus?: string | null): boolean {
  return verificationStatus === "verified";
}

export function SahaDashboardPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    (async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        navigate("/login");
        return;
      }
      const { data: saha } = await supabase
        .from("saha_profiles")
        .select("*")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      setProfile(saha);
      if (saha) {
        const [{ data: asn }, { data: earn }] = await Promise.all([
          supabase.from("booking_assignments").select("*").eq("attendant_id", saha.attendant_id).order("assigned_at", { ascending: false }),
          supabase.from("saha_earnings").select("*").eq("attendant_id", saha.attendant_id).order("created_at", { ascending: false }),
        ]);
        setAssignments(asn || []);
        setEarnings(earn || []);
      }
      setLoading(false);
    })();
  }, [navigate]);

  async function handleGpsCheckIn(bookingId: string) {
    setStatusMsg(null);
    if (!canAcceptOperationalShifts(profile?.verification_status)) {
      setStatusMsg("Verification pending: operational check-ins unlock after coordinator approval.");
      return;
    }
    if (!navigator.geolocation || !supabase || !profile) {
      setStatusMsg("Explicit GPS permission is required for shift check-in.");
      return;
    }
    const client = supabase;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const attendanceId = `ATT-${Date.now().toString(36).toUpperCase()}`;
        await client.from("attendance").insert({
          attendance_id: attendanceId,
          booking_id: bookingId,
          attendant_id: profile.attendant_id,
          check_in_time: new Date().toISOString(),
          check_in_location: `GPS (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`,
          attendance_status: "checked_in",
        });
        setStatusMsg("Shift checked in with consented GPS verification.");
      },
      () => setStatusMsg("GPS permission denied. Please enable location access to check in."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleSignOut() {
    if (supabase) await supabase.auth.signOut();
    navigate("/login");
  }

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading Saha Portal...</div>;

  const isVerified = canAcceptOperationalShifts(profile?.verification_status);

  return (
    <div className="min-h-screen pb-16">
      <header className="bg-emerald-900 text-white px-4 py-4 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">LifeSakhi Saha App</span>
          <h1 className="text-base font-bold">{profile?.full_name || "Saha Caregiver"}</h1>
        </div>
        <button onClick={handleSignOut} className="inline-flex items-center gap-1 text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg">
          <LogOut className="size-3.5" /> Exit
        </button>
      </header>

      <main className="max-w-xl mx-auto p-4 space-y-4">
        {!isVerified && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-900">
            <ShieldAlert className="size-5 shrink-0 text-amber-700" />
            <div>
              <strong>Verification Status: {profile?.verification_status || "pending"}</strong>
              <p className="mt-1 text-amber-800">Complete identity &amp; qualification verification to unlock live shift assignments.</p>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">{statusMsg}</div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <div className="text-[11px] text-slate-500 flex items-center gap-1"><Calendar className="size-3.5 text-emerald-700" /> Assignments</div>
            <div className="text-xl font-bold mt-1">{assignments.length}</div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <div className="text-[11px] text-slate-500 flex items-center gap-1"><Wallet className="size-3.5 text-amber-700" /> Payouts</div>
            <div className="text-xl font-bold mt-1">{earnings.length}</div>
          </div>
        </div>

        <section className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Assigned Duties</h2>
          {assignments.length === 0 ? (
            <p className="text-xs text-slate-500">No assignments yet.</p>
          ) : (
            assignments.map((a) => (
              <div key={a.assignment_id} className="rounded-xl border border-stone-200 p-3 space-y-2 text-xs">
                <div className="flex justify-between font-semibold">
                  <span>Booking {a.booking_id}</span>
                  <span className="uppercase text-emerald-700">{a.assignment_status}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleGpsCheckIn(a.booking_id)} className="flex-1 h-9 rounded-lg bg-emerald-700 text-white font-semibold flex items-center justify-center gap-1">
                    <MapPin className="size-3.5" /> GPS Check-In
                  </button>
                  <button className="flex-1 h-9 rounded-lg border border-stone-300 font-medium flex items-center justify-center gap-1">
                    <Clock className="size-3.5" /> Check-Out
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
