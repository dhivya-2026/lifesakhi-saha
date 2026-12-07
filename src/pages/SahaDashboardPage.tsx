import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  MapPin,
  ShieldAlert,
  Wallet,
  LogOut,
  Calendar,
  AlertTriangle,
  ClipboardCheck,
  ShieldCheck,
  Phone,
  KeyRound,
} from "lucide-react";
import { supabase, SAHA_APP_CONFIG } from "../lib/supabase";
import { ChangePasswordModal } from "../components/ChangePasswordModal";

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
  const [tab, setTab] = useState<"duties" | "checklist" | "earnings" | "incident">("duties");
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [incidentDesc, setIncidentDesc] = useState("");
  const [incidentCat, setIncidentCat] = useState("delay");
  const [pwModalOpen, setPwModalOpen] = useState(false);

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
      setStatusMsg(`Availability switched to ${next}.`);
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

  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-[#5B6864]">Loading LifeSakhi Saha App...</div>;

  const isVerified = canAcceptOperationalShifts(profile?.verification_status);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F2B28] pb-24">
      {/* Branded Mobile-First Header */}
      <header className="bg-[#1F4E46] text-[#FAF7F2] px-4 py-4 shadow-xs">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-white/15 border border-white/25 grid place-items-center font-display font-bold text-lg">
              L
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <a href={SAHA_APP_CONFIG.websiteUrl} className="font-display text-base font-semibold hover:underline">
                  LifeSakhi <span className="text-emerald-200/70 font-normal">|</span> Saha
                </a>
                {isVerified && <ShieldCheck className="size-3.5 text-emerald-300" />}
              </div>
              <p className="text-[11px] text-emerald-100/90">{profile?.full_name || "Care Companion"} · {profile?.city || "South India"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleAvailability}
              className={`text-[11px] px-3 py-1.5 rounded-full font-semibold capitalize ${
                profile?.availability_status === "available"
                  ? "bg-emerald-500 text-white"
                  : "bg-[#C46A4E] text-white"
              }`}
            >
              {profile?.availability_status || "available"}
            </button>
            <button
              type="button"
              onClick={() => setPwModalOpen(true)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20"
              title="Change Password"
              aria-label="Change Password"
            >
              <KeyRound className="size-4" />
            </button>
            <button onClick={handleSignOut} className="p-2 rounded-full bg-white/10 hover:bg-white/20" title="Sign Out">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />

      <main className="max-w-xl mx-auto p-4 space-y-4">
        {!isVerified && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-900">
            <ShieldAlert className="size-5 shrink-0 text-amber-700" />
            <div>
              <strong>Verification Status: {profile?.verification_status || "pending"}</strong>
              <p className="mt-1 text-amber-800">Complete KYC &amp; qualification review to unlock live shift assignments.</p>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-xl bg-[#E8F1EE] border border-[#1F4E46]/20 p-3 text-xs font-medium text-[#1F4E46]">
            {statusMsg}
          </div>
        )}

        {/* Quick KPI Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="card-soft p-3.5 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#5B6864]">Duties</div>
            <div className="font-display text-2xl font-semibold text-[#1F4E46]">{assignments.length}</div>
          </div>
          <div className="card-soft p-3.5 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#5B6864]">Status</div>
            <div className="text-xs font-bold mt-1.5 capitalize text-[#1F4E46]">{profile?.verification_status || "pending"}</div>
          </div>
          <div className="card-soft p-3.5 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#5B6864]">Payouts</div>
            <div className="font-display text-2xl font-semibold text-[#C46A4E]">{earnings.length}</div>
          </div>
        </div>

        {tab === "duties" && (
          <section className="card-soft p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Assigned Duties</h2>
              <a href="tel:+918825493949" className="text-[11px] font-semibold text-[#1F4E46] inline-flex items-center gap-1">
                <Phone className="size-3" /> Ops Desk
              </a>
            </div>
            {assignments.length === 0 ? (
              <div className="rounded-xl bg-[#FAF7F2] border border-dashed border-[#D8CFC4] p-6 text-center text-xs text-[#5B6864]">
                No shifts assigned right now. Keep your status set to <strong>Available</strong> to receive new duties.
              </div>
            ) : (
              assignments.map((a) => (
                <div key={a.assignment_id} className="rounded-2xl border border-[#E8E2D9] bg-[#FAF7F2]/60 p-4 space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-[#1F4E46]">{a.booking_id}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E8F1EE] text-[#1F4E46] uppercase font-bold text-[10px]">
                      {a.assignment_status}
                    </span>
                  </div>
                  {a.assignment_status === "offered" && (
                    <div className="flex gap-2">
                      <button onClick={() => handleRespondAssignment(a.assignment_id, "accepted")} className="flex-1 h-10 rounded-full bg-[#1F4E46] text-white font-semibold flex items-center justify-center gap-1">
                        <CheckCircle2 className="size-4" /> Accept Duty
                      </button>
                      <button onClick={() => handleRespondAssignment(a.assignment_id, "rejected")} className="flex-1 h-10 rounded-full border border-red-300 text-red-700 font-semibold">
                        Decline
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button onClick={() => handleAttendance(a.booking_id, "check_in")} className="flex-1 h-10 rounded-full bg-[#C46A4E] text-white font-semibold flex items-center justify-center gap-1">
                      <MapPin className="size-4" /> GPS Check-In
                    </button>
                    <button onClick={() => handleAttendance(a.booking_id, "check_out")} className="flex-1 h-10 rounded-full border border-[#D8CFC4] bg-white font-semibold flex items-center justify-center gap-1">
                      <Clock className="size-4" /> Check-Out
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {tab === "checklist" && (
          <section className="card-soft p-4 space-y-3">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <ClipboardCheck className="size-5 text-[#1F4E46]" /> Service Scope Checklists
            </h2>
            <p className="text-xs text-[#5B6864]">Tap each approved step during your active shift to log completion.</p>
            <div className="space-y-2">
              {checklists.slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleCompleteChecklistItem(assignments[0]?.booking_id || "ACTIVE-SHIFT", item)}
                  className="w-full text-left p-3 rounded-xl bg-[#FAF7F2] hover:bg-[#E8F1EE] border border-[#EDE0D4] text-xs font-medium flex items-center justify-between"
                >
                  <span>{item.title}</span>
                  <span className="text-[10px] font-bold text-[#1F4E46]">Mark Done</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {tab === "earnings" && (
          <section className="card-soft p-4 space-y-3">
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <Wallet className="size-5 text-[#C46A4E]" /> Earnings &amp; Payouts
            </h2>
            {earnings.length === 0 ? (
              <p className="text-xs text-[#5B6864]">Completed shift payouts will appear here once verified by Finance.</p>
            ) : (
              earnings.map((e) => (
                <div key={e.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] flex justify-between text-xs">
                  <span>Booking {e.booking_id}</span>
                  <strong className="text-[#1F4E46]">₹{e.net_payout} ({e.payout_status})</strong>
                </div>
              ))
            )}
            <a href={SAHA_APP_CONFIG.websiteUrl} className="block text-center text-xs text-[#1F4E46] underline pt-2">
              Visit LifeSakhi Main Website
            </a>
          </section>
        )}

        {tab === "incident" && (
          <section className="card-soft p-4 border-red-200 space-y-3">
            <h2 className="font-display text-lg font-semibold text-red-800 flex items-center gap-2">
              <AlertTriangle className="size-5" /> Incident &amp; Emergency Escalation
            </h2>
            <form onSubmit={handleReportIncident} className="space-y-3 text-xs">
              <select value={incidentCat} onChange={(e) => setIncidentCat(e.target.value)} className="w-full h-11 rounded-xl border border-[#D8CFC4] px-3">
                <option value="delay">Arrival Delay / Replacement Needed</option>
                <option value="medical_emergency">Medical Emergency</option>
                <option value="fall">Patient Fall / Safety Incident</option>
                <option value="unsafe_condition">Unsafe Condition / Harassment</option>
              </select>
              <textarea required rows={3} value={incidentDesc} onChange={(e) => setIncidentDesc(e.target.value)} placeholder="Describe the situation clearly..." className="w-full rounded-xl border border-[#D8CFC4] p-3" />
              <button type="submit" className="w-full h-11 rounded-full bg-red-700 hover:bg-red-800 text-white font-semibold">
                Escalate to 24/7 Operations Desk
              </button>
            </form>
          </section>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E8E2D9] px-2 py-2 z-20">
        <div className="max-w-xl mx-auto grid grid-cols-4 gap-1 text-[11px] font-semibold">
          {[
            { id: "duties", label: "Duties", icon: Calendar },
            { id: "checklist", label: "Checklist", icon: ClipboardCheck },
            { id: "earnings", label: "Earnings", icon: Wallet },
            { id: "incident", label: "SOS / Help", icon: AlertTriangle },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as any)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl ${
                  active ? "bg-[#E8F1EE] text-[#1F4E46]" : "text-[#5B6864]"
                }`}
              >
                <Icon className="size-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
