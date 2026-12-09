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
  Award,
  Navigation,
} from "lucide-react";
import { supabase, SAHA_APP_CONFIG } from "../lib/supabase";
import { ChangePasswordModal } from "../components/ChangePasswordModal";

export const SAHA_AVAILABILITY_STATES = [
  "available",
  "busy",
  "on_break",
  "on_leave",
  "unavailable",
  "pending_confirmation",
  "offline",
  "emergency",
] as const;

export function canAcceptOperationalShifts(verificationStatus?: string | null): boolean {
  return verificationStatus === "verified";
}

export function SahaDashboardPage() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string>("");
  const [profile, setProfile] = useState<any>(null);
  const [affiliation, setAffiliation] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [checklists, setChecklists] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [skillsCatalog, setSkillsCatalog] = useState<any[]>([]);
  const [mySkills, setMySkills] = useState<any[]>([]);
  const [availabilitySlots, setAvailabilitySlots] = useState<any[]>([]);
  const [locConsent, setLocConsent] = useState<any>(null);

  const [tab, setTab] = useState<"duties" | "skills" | "availability" | "checklist" | "earnings" | "incident">("duties");
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [pwModalOpen, setPwModalOpen] = useState(false);

  // Forms
  const [skillForm, setSkillForm] = useState({ skill_code: "elderly-companionship", competency_level: "experienced", issuing_institution: "", evidence_url: "" });
  const [slotForm, setSlotForm] = useState({ available_date: "", start_time: "08:00", end_time: "20:00", shift_slot: "morning", availability_status: "available" });
  const [declineReasonByAsn, setDeclineReasonByAsn] = useState<Record<string, string>>({});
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

    const { data: cat } = await client.from("skills_catalogue").select("*").eq("is_active", true).order("display_name");
    setSkillsCatalog(cat || []);

    if (saha) {
      const [{ data: asn }, { data: earn }, { data: cl }, { data: sk }, { data: slots }, { data: lc }, { data: aff }] = await Promise.all([
        client.from("booking_assignments").select("*").eq("attendant_id", saha.attendant_id).order("assigned_at", { ascending: false }),
        client.from("saha_earnings").select("*").eq("attendant_id", saha.attendant_id).order("created_at", { ascending: false }),
        client.from("service_checklists").select("*").order("step_order"),
        client.from("saha_skills").select("*").eq("attendant_id", saha.attendant_id),
        client.from("saha_availability").select("*").eq("attendant_id", saha.attendant_id).order("available_date", { ascending: true }),
        client.from("saha_location_consents").select("*").eq("attendant_id", saha.attendant_id).maybeSingle(),
        client.from("partner_workforce_affiliations").select("*, organisations(name)").eq("attendant_id", saha.attendant_id).eq("affiliation_status", "active").maybeSingle(),
      ]);
      setAssignments(asn || []);
      setEarnings(earn || []);
      setChecklists(cl || []);
      setMySkills(sk || []);
      setAvailabilitySlots(slots || []);
      setLocConsent(lc || null);
      setAffiliation(aff || null);
    }
  }

  useEffect(() => {
    (async () => {
      await loadSahaData();
      setLoading(false);
    })();
  }, [navigate]);

  async function handleAvailabilityChange(nextState: string) {
    if (!supabase || !profile) return;
    const { error } = await supabase
      .from("saha_profiles")
      .update({
        availability_status: nextState,
        availability_confirmed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("attendant_id", profile.attendant_id);
    if (error) setStatusMsg(`Error updating availability: ${error.message}`);
    else {
      setStatusMsg(`Availability updated & confirmed as "${nextState}".`);
      await loadSahaData();
    }
  }

  async function handleAddSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !profile) return;
    const { error } = await supabase.from("saha_availability").insert({
      availability_id: `AVL-${Date.now().toString(36).toUpperCase()}`,
      attendant_id: profile.attendant_id,
      available_date: slotForm.available_date,
      start_time: slotForm.start_time,
      end_time: slotForm.end_time,
      shift_slot: slotForm.shift_slot,
      availability_status: slotForm.availability_status,
      confirmed_at: new Date().toISOString(),
    });
    if (error) setStatusMsg(`Error saving slot: ${error.message}`);
    else {
      setSlotForm({ available_date: "", start_time: "08:00", end_time: "20:00", shift_slot: "morning", availability_status: "available" });
      setStatusMsg("Availability schedule slot saved.");
      await loadSahaData();
    }
  }

  async function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !profile) return;
    const catItem = skillsCatalog.find((c) => c.skill_code === skillForm.skill_code);
    const { error } = await supabase.from("saha_skills").upsert(
      {
        attendant_id: profile.attendant_id,
        skill_code: skillForm.skill_code,
        skill_name: catItem?.display_name || skillForm.skill_code,
        category: catItem?.category || "personal_care",
        competency_level: skillForm.competency_level,
        verification_status: "self_declared", // Always starts self_declared; Admin verifies
        issuing_institution: skillForm.issuing_institution || null,
        evidence_url: skillForm.evidence_url || null,
      },
      { onConflict: "attendant_id,skill_name" }
    );
    if (error) setStatusMsg(`Error submitting skill: ${error.message}`);
    else {
      setSkillForm({ skill_code: "elderly-companionship", competency_level: "experienced", issuing_institution: "", evidence_url: "" });
      setStatusMsg("Skill submitted as Self-Declared. Coordinator verification required before clinical/regulated duties.");
      await loadSahaData();
    }
  }

  async function handleSaveLocationConsent(optedIn: boolean, scope: "assignment_only" | "available_and_assignment" | "revoked") {
    if (!supabase || !profile) return;
    const { error } = await supabase.from("saha_location_consents").upsert(
      {
        attendant_id: profile.attendant_id,
        is_opted_in: optedIn,
        consent_scope: scope,
        purpose_acknowledged: optedIn,
        granted_at: optedIn ? new Date().toISOString() : locConsent?.granted_at || null,
        revoked_at: optedIn ? null : new Date().toISOString(),
      },
      { onConflict: "attendant_id" }
    );
    if (error) setStatusMsg(`Error updating consent: ${error.message}`);
    else {
      setStatusMsg(optedIn ? `Location consent active (${scope}).` : "Location tracking consent revoked. No background GPS will be recorded.");
      await loadSahaData();
    }
  }

  async function handleShareLocationOnce() {
    setStatusMsg(null);
    if (!navigator.geolocation || !supabase) {
      setStatusMsg("Browser GPS is unavailable.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { error } = await supabase!.rpc("record_saha_location_update", {
          p_latitude: pos.coords.latitude,
          p_longitude: pos.coords.longitude,
          p_accuracy_meters: pos.coords.accuracy,
          p_context: "availability_check",
          p_city_area: profile?.city || null,
        });
        if (error) setStatusMsg(`Location Blocked: ${error.message}`);
        else {
          setStatusMsg("Consented operational area location updated cleanly.");
          await loadSahaData();
        }
      },
      () => setStatusMsg("GPS permission denied by browser."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleRespondAssignment(assignmentId: string, decision: "accepted" | "rejected") {
    if (!supabase) return;
    const reason = declineReasonByAsn[assignmentId];
    const { error } = await supabase.rpc("respond_to_assignment", {
      p_assignment_id: assignmentId,
      p_decision: decision,
      p_reason: reason || null,
    });
    if (error) setStatusMsg(`Error: ${error.message}`);
    else {
      setStatusMsg(`Assignment ${decision}.`);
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
          await handleAvailabilityChange("available");
          setStatusMsg("Shift checked out & status refreshed to Available.");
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

  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-[#5B6864]">Loading LifeSakhi | Saha App...</div>;

  const isVerified = canAcceptOperationalShifts(profile?.verification_status);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F2B28] pb-24">
      <header className="bg-[#1F4E46] text-[#FAF7F2] px-4 py-4 shadow-xs">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-white/15 border border-white/25 grid place-items-center font-display font-bold text-lg">
              L
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <a href={SAHA_APP_CONFIG.websiteUrl} className="font-display text-base font-semibold hover:underline">
                  LifeSakhi <span className="text-emerald-200/70 font-normal">|</span> Saha
                </a>
                {isVerified && <ShieldCheck className="size-3.5 text-emerald-300" />}
                {affiliation?.organisations?.name && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/15 text-emerald-100">
                    Partner: {affiliation.organisations.name}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-emerald-100/90">{profile?.full_name || "Saha Companion"} · {profile?.city || "South India"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={profile?.availability_status || "unavailable"}
              onChange={(e) => handleAvailabilityChange(e.target.value)}
              aria-label="Availability status"
              className="text-[11px] px-2.5 py-1.5 rounded-full font-semibold capitalize bg-white text-[#1F2B28]"
            >
              {SAHA_AVAILABILITY_STATES.map((st) => (
                <option key={st} value={st}>{st.replace(/_/g, " ")}</option>
              ))}
            </select>
            <button type="button" onClick={() => setPwModalOpen(true)} className="p-2 rounded-full bg-white/10 hover:bg-white/20" title="Change Password">
              <KeyRound className="size-4" />
            </button>
            <button onClick={handleSignOut} className="p-2 rounded-full bg-white/10 hover:bg-white/20" title="Sign Out">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />

      <main className="max-w-2xl mx-auto p-4 space-y-4">
        {!isVerified && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-900">
            <ShieldAlert className="size-5 shrink-0 text-amber-700" />
            <div>
              <strong>Verification Status: {profile?.verification_status || "pending"}</strong>
              <p className="mt-1 text-amber-800">Complete identity &amp; qualification verification to unlock operational shift assignments.</p>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-xl bg-[#E8F1EE] border border-[#1F4E46]/20 p-3 text-xs font-medium text-[#1F4E46] flex justify-between items-center">
            <span>{statusMsg}</span>
            <button onClick={() => setStatusMsg(null)} className="underline text-[11px]">OK</button>
          </div>
        )}

        {/* KPI Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="card-soft p-3.5 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#5B6864]">Duties</div>
            <div className="font-display text-2xl font-semibold text-[#1F4E46]">{assignments.length}</div>
          </div>
          <div className="card-soft p-3.5 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#5B6864]">Verified Skills</div>
            <div className="font-display text-2xl font-semibold text-[#1F4E46]">
              {mySkills.filter((s) => s.verification_status === "verified").length}
            </div>
          </div>
          <div className="card-soft p-3.5 text-center">
            <div className="text-[10px] uppercase tracking-wider text-[#5B6864]">Location Opt-In</div>
            <div className="text-xs font-bold mt-1.5 text-[#1F4E46]">
              {locConsent?.is_opted_in ? locConsent.consent_scope.replace(/_/g, " ") : "Off (Private)"}
            </div>
          </div>
        </div>

        {/* DUTIES TAB */}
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
                No shifts assigned right now. Confirm your availability in the header or Availability tab.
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
                    <div className="space-y-2">
                      <input
                        value={declineReasonByAsn[a.assignment_id] || ""}
                        onChange={(e) => setDeclineReasonByAsn((prev) => ({ ...prev, [a.assignment_id]: e.target.value }))}
                        placeholder="Optional reason if declining..."
                        className="w-full h-9 rounded-lg border border-[#D8CFC4] px-3 text-xs bg-white"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => handleRespondAssignment(a.assignment_id, "accepted")} className="flex-1 h-10 rounded-full bg-[#1F4E46] text-white font-semibold flex items-center justify-center gap-1">
                          <CheckCircle2 className="size-4" /> Accept Duty
                        </button>
                        <button onClick={() => handleRespondAssignment(a.assignment_id, "rejected")} className="flex-1 h-10 rounded-full border border-red-300 text-red-700 font-semibold">
                          Decline
                        </button>
                      </div>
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

        {/* SKILLS & COMPETENCIES TAB */}
        {tab === "skills" && (
          <div className="space-y-4">
            <section className="card-soft p-5 space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Award className="size-5 text-[#1F4E46]" /> Structured Skills &amp; Qualifications
              </h2>
              <p className="text-xs text-[#5B6864]">
                Self-declared skills require LifeSakhi Verification Team approval before unlocking clinical or regulated duties.
              </p>
              <form onSubmit={handleAddSkill} className="space-y-2.5 text-xs">
                <select value={skillForm.skill_code} onChange={(e) => setSkillForm({ ...skillForm, skill_code: e.target.value })} className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
                  {(skillsCatalog.length > 0 ? skillsCatalog : [
                    { skill_code: "elderly-companionship", display_name: "Elderly Companionship & Daily Living" },
                    { skill_code: "hospital-bedside", display_name: "Hospital Bedside Assistance" },
                    { skill_code: "clinical-nursing", display_name: "GNM / B.Sc Clinical Nursing" },
                  ]).map((sk) => (
                    <option key={sk.skill_code} value={sk.skill_code}>{sk.display_name}</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select value={skillForm.competency_level} onChange={(e) => setSkillForm({ ...skillForm, competency_level: e.target.value })} className="h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
                    <option value="foundational">Foundational</option>
                    <option value="experienced">Experienced</option>
                    <option value="licensed_specialist">Licensed Specialist</option>
                  </select>
                  <input value={skillForm.issuing_institution} onChange={(e) => setSkillForm({ ...skillForm, issuing_institution: e.target.value })} placeholder="Institution / SHG Centre" className="h-10 rounded-xl border border-[#D8CFC4] px-3" />
                </div>
                <button type="submit" className="w-full h-10 rounded-full bg-[#1F4E46] text-white font-semibold">
                  Submit Skill for Verification
                </button>
              </form>
            </section>

            <section className="card-soft p-5 space-y-2.5">
              <h3 className="font-semibold text-sm">Your Registered Skills ({mySkills.length})</h3>
              {mySkills.length === 0 ? (
                <p className="text-xs text-[#5B6864]">No skills declared yet. Add your training or qualifications above.</p>
              ) : (
                mySkills.map((sk) => (
                  <div key={sk.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-[#1F2B28]">{sk.skill_name}</div>
                      <div className="text-[11px] text-[#5B6864]">{sk.competency_level} {sk.issuing_institution ? `· ${sk.issuing_institution}` : ""}</div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      sk.verification_status === "verified" ? "bg-emerald-100 text-emerald-800" :
                      sk.verification_status === "expired" ? "bg-red-100 text-red-800" :
                      "bg-amber-100 text-amber-800"
                    }`}>
                      {sk.verification_status.replace(/_/g, " ")}
                    </span>
                  </div>
                ))
              )}
            </section>
          </div>
        )}

        {/* AVAILABILITY & CONSENTED LOCATION TAB */}
        {tab === "availability" && (
          <div className="space-y-4">
            <section className="card-soft p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Active Availability &amp; Schedule Slots</h2>
                <button
                  type="button"
                  onClick={() => handleAvailabilityChange(profile?.availability_status || "available")}
                  className="text-xs font-semibold text-[#1F4E46] underline"
                >
                  Confirm Status Now
                </button>
              </div>
              <form onSubmit={handleAddSlot} className="space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" required value={slotForm.available_date} onChange={(e) => setSlotForm({ ...slotForm, available_date: e.target.value })} className="h-10 rounded-xl border border-[#D8CFC4] px-3" />
                  <select value={slotForm.shift_slot} onChange={(e) => setSlotForm({ ...slotForm, shift_slot: e.target.value })} className="h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
                    <option value="morning">Morning Shift</option>
                    <option value="evening">Evening Shift</option>
                    <option value="night">Night Shift</option>
                    <option value="full_day_24h">24h Live-In</option>
                  </select>
                </div>
                <button type="submit" className="w-full h-10 rounded-full bg-[#1F4E46] text-white font-semibold">Add Schedule Slot</button>
              </form>
              {availabilitySlots.length > 0 && (
                <ul className="space-y-2 pt-2 text-xs">
                  {availabilitySlots.slice(0, 6).map((sl) => (
                    <li key={sl.availability_id} className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] flex justify-between">
                      <span>{sl.available_date} · {sl.shift_slot}</span>
                      <span className="font-semibold text-[#1F4E46] capitalize">{sl.availability_status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Purpose-Limited Location Consent */}
            <section className="card-soft p-5 space-y-3 border-[#1F4E46]/25">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Navigation className="size-4 text-[#C46A4E]" /> Privacy-Protected Location Consent
              </h2>
              <p className="text-xs text-[#5B6864] leading-relaxed">
                LifeSakhi <strong>never tracks 24/7 background location</strong>. Location is used strictly for shift attendance or active assignment travel when you opt in below, and expires automatically after 30 days.
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleSaveLocationConsent(true, "assignment_only")}
                  className="px-3.5 py-2 rounded-full bg-[#1F4E46] text-white font-semibold"
                >
                  Opt In: Active Assignments Only
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveLocationConsent(true, "available_and_assignment")}
                  className="px-3.5 py-2 rounded-full border border-[#1F4E46] text-[#1F4E46] font-semibold"
                >
                  Opt In: Available + Assignments
                </button>
                {locConsent?.is_opted_in && (
                  <>
                    <button
                      type="button"
                      onClick={handleShareLocationOnce}
                      className="px-3.5 py-2 rounded-full bg-[#C46A4E] text-white font-semibold"
                    >
                      Share Current Operational Area
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveLocationConsent(false, "revoked")}
                      className="px-3.5 py-2 rounded-full bg-red-50 text-red-700 font-semibold"
                    >
                      Revoke Consent
                    </button>
                  </>
                )}
              </div>
            </section>
          </div>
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
              <p className="text-xs text-[#5B6864]">Completed shift payouts appear here once verified by Finance.</p>
            ) : (
              earnings.map((e) => (
                <div key={e.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] flex justify-between text-xs">
                  <span>Booking {e.booking_id}</span>
                  <strong className="text-[#1F4E46]">₹{e.net_payout} ({e.payout_status})</strong>
                </div>
              ))
            )}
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
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E8E2D9] px-1 py-2 z-20">
        <div className="max-w-2xl mx-auto grid grid-cols-6 gap-1 text-[10px] font-semibold">
          {[
            { id: "duties", label: "Duties", icon: Calendar },
            { id: "skills", label: "Skills", icon: Award },
            { id: "availability", label: "Schedule", icon: Navigation },
            { id: "checklist", label: "Checklist", icon: ClipboardCheck },
            { id: "earnings", label: "Earnings", icon: Wallet },
            { id: "incident", label: "SOS", icon: AlertTriangle },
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
