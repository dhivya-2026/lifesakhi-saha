import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Clock, MapPin, ShieldAlert, Wallet, LogOut, Calendar, AlertTriangle, ClipboardCheck } from "lucide-react";
import { supabase } from "../lib/supabase";

export function canAcceptOperationalShifts(verificationStatus?: string | null): boolean {
  return verificationStatus === "verified";
}

export function SahaDashboardPage() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string>("");
  const [profile, setProfile] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [checklists, setChecklists] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [incidentDesc, setIncidentDesc] = useState("");
  const [incidentCat, setIncidentCat] = useState("delay");

  async function loadSahaData() {
    if (!supabase) return;
    const client = supabase;
    const { data: sessionData } = await client.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) {
      navigate("/login");
      return;
    }
    setUserId(user.id);
    const { data: saha } = await client.from("saha_profiles").select("*").eq("auth_user_id", user.id).maybeSingle();
    setProfile(saha);
    if (saha) {
      const [{ data: asn }, { data: earn }, { data: cl }] = await Promise.all([
        client.from("booking_assignments").select("*").eq("attendant_id", saha.attendant_id).order("assigned_at", { ascending: false }),
        client.from("saha_earnings").select("*").eq("attendant_id", saha.attendant_id).order("created_at", { ascending: false }),
        client.from("service_checklists").select("*").order("step_order"),
      ]);
      setAssignments(asn || []);
      setEarnings(earn || []);
      setChecklists(cl || []);
    }
  }

  useEffect(() => {
    (async () => {
      await loadSahaData();
      setLoading(false);
    })();
  }, [navigate]);

  async function toggleAvailability() {
    if (!supabase || !profile) return;
    const next = profile.availability_status === "available" ? "unavailable" : "available";
    const { error } = await supabase
      .from("saha_profiles")
      .update({ availability_status: next, updated_at: new Date().toISOString() })
      .eq("attendant_id", profile.attendant_id);
    if (!error) {
      setStatusMsg(`Availability updated to ${next}.`);
      await loadSahaData();
    }
  }

  async function handleRespondAssignment(assignmentId: string, status: "accepted" | "rejected") {
    if (!supabase) return;
    const { error } = await supabase
      .from("booking_assignments")
      .update({
        assignment_status: status,
        accepted_at: status === "accepted" ? new Date().toISOString() : null,
        rejected_at: status === "rejected" ? new Date().toISOString() : null,
      })
      .eq("assignment_id", assignmentId);
    if (!error) {
      setStatusMsg(`Assignment ${status}.`);
      await loadSahaData();
    }
  }

  async function handleAttendance(bookingId: string, mode: "check_in" | "check_out") {
    setStatusMsg(null);
    if (!canAcceptOperationalShifts(profile?.verification_status)) {
      setStatusMsg("Verification pending: operational attendance unlocks after coordinator approval.");
      return;
    }
    if (!navigator.geolocation || !supabase || !profile) {
      setStatusMsg("Explicit GPS permission is required for shift attendance.");
      return;
    }
    const client = supabase;
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = `GPS (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`;
        if (mode === "check_in") {
          await client.from("attendance").insert({
            attendance_id: `ATT-${Date.now().toString(36).toUpperCase()}`,
            booking_id: bookingId,
            attendant_id: profile.attendant_id,
            check_in_time: new Date().toISOString(),
            check_in_location: coords,
            attendance_status: "checked_in",
          });
          setStatusMsg("Shift checked in with consented GPS verification.");
        } else {
          await client
            .from("attendance")
            .update({ check_out_time: new Date().toISOString(), check_out_location: coords, attendance_status: "checked_out" })
            .eq("booking_id", bookingId)
            .eq("attendant_id", profile.attendant_id)
            .eq("attendance_status", "checked_in");
          setStatusMsg("Shift checked out successfully.");
        }
      },
      () => setStatusMsg("GPS permission denied. Enable location permission to record attendance."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleCompleteChecklistItem(bookingId: string, item: any) {
    if (!supabase || !profile) return;
    await supabase.from("checklist_responses").insert({
      booking_id: bookingId,
      attendant_id: profile.attendant_id,
      checklist_item_id: item.id,
      item_label: item.title,
      completed: true,
    });
    setStatusMsg(`Checklist step recorded: "${item.title}"`);
  }

  async function handleReportIncident(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !incidentDesc.trim()) return;
    const code = `INC-${Date.now().toString(36).toUpperCase()}`;
    const { error } = await supabase.from("incidents").insert({
      incident_code: code,
      booking_id: assignments[0]?.booking_id || null,
      reported_by: userId || null,
      reporter_role: "saha_attendant",
      category: incidentCat,
      severity: incidentCat === "medical_emergency" || incidentCat === "fall" ? "critical" : "high",
      description: incidentDesc.trim(),
      status: "open",
    });
    if (!error) {
      setIncidentDesc("");
      setStatusMsg(`Incident ${code} escalated to Operations Command Centre.`);
    }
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
        <div className="flex items-center gap-2">
          <button onClick={toggleAvailability} className="text-[11px] bg-emerald-700 px-3 py-1.5 rounded-lg font-semibold capitalize">
            {profile?.availability_status || "available"}
          </button>
          <button onClick={handleSignOut} className="inline-flex items-center gap-1 text-xs bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg">
            <LogOut className="size-3.5" /> Exit
          </button>
        </div>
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

        {statusMsg && <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">{statusMsg}</div>}

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <div className="text-[11px] text-slate-500 flex items-center gap-1"><Calendar className="size-3.5 text-emerald-700" /> Assignments</div>
            <div className="text-xl font-bold mt-1">{assignments.length}</div>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <div className="text-[11px] text-slate-500 flex items-center gap-1"><Wallet className="size-3.5 text-amber-700" /> Payout Records</div>
            <div className="text-xl font-bold mt-1">{earnings.length}</div>
          </div>
        </div>

        <section className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Assigned Duties</h2>
          {assignments.length === 0 ? (
            <p className="text-xs text-slate-500">No assignments yet.</p>
          ) : (
            assignments.map((a) => (
              <div key={a.assignment_id} className="rounded-xl border border-stone-200 p-3 space-y-2.5 text-xs">
                <div className="flex justify-between font-semibold">
                  <span>Booking {a.booking_id}</span>
                  <span className="uppercase text-emerald-700">{a.assignment_status}</span>
                </div>
                {a.assignment_status === "offered" && (
                  <div className="flex gap-2">
                    <button onClick={() => handleRespondAssignment(a.assignment_id, "accepted")} className="flex-1 h-9 rounded-lg bg-emerald-700 text-white font-semibold flex items-center justify-center gap-1">
                      <CheckCircle2 className="size-3.5" /> Accept
                    </button>
                    <button onClick={() => handleRespondAssignment(a.assignment_id, "rejected")} className="flex-1 h-9 rounded-lg border border-red-300 text-red-700 font-semibold">
                      Decline
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                  <button onClick={() => handleAttendance(a.booking_id, "check_in")} className="flex-1 h-9 rounded-lg bg-emerald-700 text-white font-semibold flex items-center justify-center gap-1">
                    <MapPin className="size-3.5" /> GPS Check-In
                  </button>
                  <button onClick={() => handleAttendance(a.booking_id, "check_out")} className="flex-1 h-9 rounded-lg border border-stone-300 font-medium flex items-center justify-center gap-1">
                    <Clock className="size-3.5" /> Check-Out
                  </button>
                </div>
                {checklists.length > 0 && (
                  <div className="pt-2 border-t border-stone-100 space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1"><ClipboardCheck className="size-3.5" /> Shift Checklist</div>
                    {checklists.slice(0, 4).map((item) => (
                      <button key={item.id} onClick={() => handleCompleteChecklistItem(a.booking_id, item)} className="w-full text-left px-2.5 py-1.5 rounded-lg bg-stone-50 hover:bg-emerald-50 text-[11px]">
                        ✓ {item.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </section>

        <section className="bg-white rounded-2xl border border-red-200 p-4 space-y-3">
          <h2 className="text-sm font-bold text-red-800 flex items-center gap-1.5"><AlertTriangle className="size-4" /> Report Incident / Escalate</h2>
          <form onSubmit={handleReportIncident} className="space-y-2.5 text-xs">
            <select value={incidentCat} onChange={(e) => setIncidentCat(e.target.value)} className="w-full h-9 rounded-xl border border-stone-300 px-3">
              <option value="delay">Arrival Delay / Replacement Needed</option>
              <option value="medical_emergency">Medical Emergency</option>
              <option value="fall">Patient Fall / Safety Incident</option>
              <option value="unsafe_condition">Unsafe Condition / Harassment</option>
            </select>
            <textarea required rows={2} value={incidentDesc} onChange={(e) => setIncidentDesc(e.target.value)} placeholder="Describe what happened..." className="w-full rounded-xl border border-stone-300 p-2.5" />
            <button type="submit" className="w-full h-9 rounded-xl bg-red-700 text-white font-semibold">Escalate to Operations Desk</button>
          </form>
        </section>
      </main>
    </div>
  );
}
