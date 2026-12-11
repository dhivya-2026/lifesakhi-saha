import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  MapPin,
  Navigation,
  Phone,
  Search,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  enqueueChecklistUpdate,
  type QueuedChecklistItem,
} from "../../lib/sahaOffline";
import { SahaEmptyState, SahaStatusBadge } from "./SahaUi";

export function AssignmentsModule({
  profile,
  assignments,
  checklists,
  checklistResponses,
  isOnline,
  queuedChecklists,
  onQueueChange,
  onRefresh,
  onMsg,
  onOpenSafetyForBooking,
}: {
  profile: any;
  assignments: any[];
  checklists: any[];
  checklistResponses: any[];
  isOnline: boolean;
  queuedChecklists: QueuedChecklistItem[];
  onQueueChange: (next: QueuedChecklistItem[]) => void;
  onRefresh: () => Promise<void>;
  onMsg: (msg: string) => void;
  onOpenSafetyForBooking: (bookingId: string) => void;
}) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedAsn, setSelectedAsn] = useState<any | null>(null);
  const [declineTarget, setDeclineTarget] = useState<any | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [completionTarget, setCompletionTarget] = useState<any | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const filtered = useMemo(() => {
    return assignments.filter((a) => {
      const st = String(a.assignment_status || "").toLowerCase();
      const bk = String(a.booking_status || "").toLowerCase();
      let statusMatch = true;
      if (filter === "pending") statusMatch = st === "offered" || st === "pending";
      else if (filter === "upcoming") statusMatch = st === "accepted" && !["in_progress", "completed", "cancelled"].includes(bk);
      else if (filter === "today") statusMatch = a.start_date === todayIso && !["cancelled", "rejected"].includes(bk);
      else if (filter === "active") statusMatch = bk === "in_progress";
      else if (filter === "completed") statusMatch = bk === "completed";
      else if (filter === "cancelled") statusMatch = ["rejected", "cancelled"].includes(st) || ["cancelled", "rejected"].includes(bk);

      const q = search.trim().toLowerCase();
      const qMatch =
        !q || `${a.booking_id} ${a.assignment_id} ${a.service_category || ""} ${a.city || ""}`.toLowerCase().includes(q);
      return statusMatch && qMatch;
    });
  }, [assignments, filter, search, todayIso]);

  async function respondAssignment(assignmentId: string, decision: "accepted" | "rejected", reason?: string) {
    if (!supabase) return;
    setBusyId(assignmentId);
    try {
      const { error } = await supabase.rpc("respond_to_assignment", {
        p_assignment_id: assignmentId,
        p_decision: decision,
        p_reason: reason || null,
      });
      if (error) onMsg(`Response note: ${error.message}`);
      else {
        onMsg(decision === "accepted" ? "Assignment confirmed! Safe reporting details are now active." : "Unavailability reported to Operations.");
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function toggleChecklistStep(bookingId: string, item: any) {
    if (!profile) return;
    if (!isOnline || !supabase) {
      const next = enqueueChecklistUpdate({
        booking_id: bookingId,
        attendant_id: profile.attendant_id,
        checklist_item_id: item.id,
        item_label: item.title,
      });
      onQueueChange(next);
      onMsg(`Offline mode: "${item.title}" queued locally and marked Pending Sync.`);
      return;
    }

    const { error } = await supabase.from("checklist_responses").insert({
      booking_id: bookingId,
      attendant_id: profile.attendant_id,
      checklist_item_id: item.id,
      item_label: item.title,
      completed: true,
    });
    if (error) onMsg(`Checklist note: ${error.message}`);
    else {
      onMsg(`Step completed: "${item.title}"`);
      await onRefresh();
    }
  }

  async function submitCompletion(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !completionTarget) return;
    setBusyId(completionTarget.booking_id);
    try {
      const { error } = await supabase.rpc("submit_saha_service_completion", {
        p_booking_id: completionTarget.booking_id,
        p_completion_notes: completionNotes.trim() || null,
      });
      if (error) onMsg(`Completion submission note: ${error.message}`);
      else {
        onMsg(`Service handover submitted for ${completionTarget.booking_id}.`);
        setCompletionTarget(null);
        setCompletionNotes("");
        setSelectedAsn(null);
        await onRefresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  const relevantChecklistItems = useMemo(() => {
    if (!selectedAsn) return [];
    const matched = checklists.filter(
      (c) => !selectedAsn.service_type || c.service_id === selectedAsn.service_type
    );
    return matched.length > 0 ? matched : checklists.slice(0, 6);
  }, [selectedAsn, checklists]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#C46A4E]">Service Delivery</span>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2B28]">My Assignments ({assignments.length})</h2>
        </div>

        <div className="relative w-full sm:w-64 text-xs">
          <Search className="size-3.5 text-[#5B6864] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search booking, city, service..."
            className="w-full h-9 rounded-full border border-[#D8CFC4] bg-white pl-8 pr-3"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5 text-xs">
        {[
          { id: "all", label: "All" },
          { id: "pending", label: "Pending Confirmation" },
          { id: "today", label: "Today" },
          { id: "upcoming", label: "Upcoming" },
          { id: "active", label: "Active" },
          { id: "completed", label: "Completed" },
          { id: "cancelled", label: "Cancelled / Declined" },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-3 py-1.5 font-semibold border ${
              filter === f.id ? "bg-[#1F4E46] text-white border-[#1F4E46]" : "bg-white border-[#D8CFC4] text-[#1F2B28]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <SahaEmptyState
          icon={<CalendarCheck className="size-6" />}
          title="No assignments matching this view"
          description="Assigned shifts and offers from LifeSakhi Care Operations appear cleanly here with reporting instructions and checklists."
        />
      ) : (
        <div className="space-y-3 text-xs">
          {filtered.map((a) => (
            <article key={a.assignment_id} className="card-soft p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-[#1F4E46]">{a.booking_id}</span>
                  <SahaStatusBadge status={a.assignment_status} />
                  {a.booking_status && <SahaStatusBadge status={a.booking_status} />}
                </div>
                <span className="text-[11px] text-[#5B6864]">{a.assignment_id}</span>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold text-[#1F2B28]">
                  {a.service_category || "Care Assignment"}
                </h3>
                <p className="text-[#5B6864] mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5 text-[#1F4E46]" /> {a.start_date || "Date TBD"} · {a.start_time || "09:00"} ({a.duration || "Shift"})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-[#C46A4E]" /> {a.city || "Bengaluru"} · {a.service_location || "Reporting location shared after confirmation"}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedAsn(a)}
                  className="rounded-full bg-[#1F4E46] text-white px-4 py-2 font-semibold inline-flex items-center gap-1.5"
                >
                  <Eye className="size-3.5" /> View Details &amp; Checklist
                </button>
                {a.assignment_status === "offered" && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === a.assignment_id}
                      onClick={() => respondAssignment(a.assignment_id, "accepted")}
                      className="rounded-full bg-emerald-700 text-white px-4 py-2 font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="size-3.5" /> Confirm Availability
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeclineTarget(a)}
                      className="rounded-full border border-red-200 text-red-700 px-4 py-2 font-semibold"
                    >
                      Report Unavailability
                    </button>
                  </>
                )}
                {a.assignment_status === "accepted" && !["completed", "cancelled"].includes(a.booking_status) && (
                  <button
                    type="button"
                    onClick={() => setCompletionTarget(a)}
                    className="rounded-full border border-[#1F4E46] text-[#1F4E46] px-4 py-2 font-semibold"
                  >
                    Submit Handover
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Detailed Assignment + Scoped Checklist Modal */}
      {selectedAsn && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-3xl border border-[#E8E2D9] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl text-xs">
            <div className="flex items-start justify-between gap-4 border-b border-[#F2ECE4] pb-4">
              <div>
                <span className="font-mono font-bold text-[#1F4E46]">{selectedAsn.booking_id}</span>
                <h3 className="font-display text-2xl font-semibold text-[#1F2B28]">
                  {selectedAsn.service_category || "Service Assignment Details"}
                </h3>
              </div>
              <button type="button" onClick={() => setSelectedAsn(null)} className="size-9 rounded-full border border-[#E8E2D9] grid place-items-center">
                <X className="size-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#FAF7F2] p-4 space-y-1.5">
                <p className="font-bold uppercase text-[#5B6864]">A &amp; B. Schedule &amp; Reporting</p>
                <p><strong>City:</strong> {selectedAsn.city}</p>
                <p><strong>Address:</strong> {selectedAsn.service_location}</p>
                <p><strong>Start:</strong> {selectedAsn.start_date} · {selectedAsn.start_time || "09:00"}</p>
                <p><strong>Duration:</strong> {selectedAsn.duration || "Scheduled shift"}</p>
              </div>
              <div className="rounded-2xl bg-[#E8F1EE]/65 p-4 space-y-1.5">
                <p className="font-bold uppercase text-[#1F4E46]">C &amp; E. Instructions &amp; Desk</p>
                <p><strong>Care Notes:</strong> {selectedAsn.special_requirements || "Follow standard service scope checklist."}</p>
                <p><strong>Scope Rule:</strong> {selectedAsn.clinical_review_required ? "Qualified GNM/B.Sc nursing scope only." : "Non-clinical personal care & companionship only."}</p>
                <p className="flex items-center gap-1 pt-1">
                  <Phone className="size-3.5 text-[#1F4E46]" />
                  <strong>Care Ops Desk:</strong> <a href="tel:+918825493949" className="underline">+91 88254 93949</a>
                </p>
              </div>
            </div>

            {/* Scoped Service Delivery Checklist */}
            <div className="rounded-2xl border border-[#E8E2D9] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-bold uppercase text-[#1F4E46] flex items-center gap-1.5">
                  <ClipboardCheck className="size-4" /> D. Service Delivery Checklist ({selectedAsn.service_category || "Standard"})
                </p>
                {queuedChecklists.some((q) => q.booking_id === selectedAsn.booking_id) && (
                  <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[10px] font-bold">
                    Pending Offline Sync
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {relevantChecklistItems.map((item: any) => {
                  const isDoneServer = checklistResponses.some(
                    (r) => r.booking_id === selectedAsn.booking_id && (r.checklist_item_id === item.id || r.item_label === item.title) && r.completed
                  );
                  const isQueued = queuedChecklists.some(
                    (q) => q.booking_id === selectedAsn.booking_id && q.item_label === item.title
                  );
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isDoneServer}
                      onClick={() => toggleChecklistStep(selectedAsn.booking_id, item)}
                      className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        isDoneServer
                          ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                          : isQueued
                            ? "bg-amber-50 border-amber-200 text-amber-900"
                            : "bg-[#FAF7F2] hover:bg-[#E8F1EE] border-[#EDE0D4]"
                      }`}
                    >
                      <span className="font-medium">{item.title}</span>
                      <span className="text-[10px] font-bold uppercase shrink-0">
                        {isDoneServer ? "Recorded" : isQueued ? "Queued Offline" : "Tap to Complete"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-[#F2ECE4]">
              <button
                type="button"
                onClick={() => {
                  const id = selectedAsn.booking_id;
                  setSelectedAsn(null);
                  onOpenSafetyForBooking(id);
                }}
                className="rounded-full border border-red-200 text-red-700 px-4 py-2 font-semibold inline-flex items-center gap-1"
              >
                <AlertTriangle className="size-3.5" /> Report Issue / Safety Concern
              </button>
              {selectedAsn.assignment_status === "accepted" && (
                <button
                  type="button"
                  onClick={() => setCompletionTarget(selectedAsn)}
                  className="rounded-full bg-[#1F4E46] text-white px-5 py-2 font-semibold"
                >
                  Submit Shift Handover &amp; Completion
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Report Unavailability Modal */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await respondAssignment(declineTarget.assignment_id, "rejected", declineReason);
              setDeclineTarget(null);
              setDeclineReason("");
            }}
            className="bg-white rounded-3xl border border-[#E8E2D9] max-w-md w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <h3 className="font-display text-lg font-semibold">Report Unavailability for {declineTarget.booking_id}</h3>
            <p className="text-[#5B6864]">Please provide a reason so our Care Desk can reassign another verified Saha immediately.</p>
            <textarea
              required
              minLength={3}
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="e.g., Family emergency or distance constraint..."
              className="w-full rounded-xl border border-[#D8CFC4] p-3"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setDeclineTarget(null)} className="rounded-full border border-[#D8CFC4] px-4 py-2 font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={busyId === declineTarget.assignment_id} className="rounded-full bg-red-700 text-white px-5 py-2 font-semibold">
                Submit Unavailability
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Service Handover Completion Modal */}
      {completionTarget && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={submitCompletion} className="bg-white rounded-3xl border border-[#E8E2D9] max-w-md w-full p-6 space-y-4 shadow-2xl text-xs">
            <h3 className="font-display text-lg font-semibold">Submit Service Completion — {completionTarget.booking_id}</h3>
            <p className="text-[#5B6864]">Confirm handover details for family &amp; coordinator review:</p>
            <textarea
              required
              rows={3}
              value={completionNotes}
              onChange={(e) => setCompletionNotes(e.target.value)}
              placeholder="Summary of care provided, meal/rest handover notes..."
              className="w-full rounded-xl border border-[#D8CFC4] p-3"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCompletionTarget(null)} className="rounded-full border border-[#D8CFC4] px-4 py-2 font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={busyId === completionTarget.booking_id} className="rounded-full bg-[#1F4E46] text-white px-5 py-2 font-semibold">
                Submit Completion
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AttendanceModule({
  profile,
  assignments,
  attendanceRows,
  corrections,
  onRefresh,
  onMsg,
}: {
  profile: any;
  assignments: any[];
  attendanceRows: any[];
  corrections: any[];
  onRefresh: () => Promise<void>;
  onMsg: (msg: string) => void;
}) {
  const acceptedDuties = assignments.filter((a) => a.assignment_status === "accepted");
  const [selectedBooking, setSelectedBooking] = useState(acceptedDuties[0]?.booking_id || "");
  const [fallbackReason, setFallbackReason] = useState("");
  const [corrForm, setCorrForm] = useState({
    booking_id: assignments[0]?.booking_id || "",
    request_type: "missed_check_in",
    reason: "",
  });
  const [busy, setBusy] = useState(false);

  const totalHours = attendanceRows.reduce((acc, r) => acc + Number(r.working_hours || 0), 0);
  const openShift = attendanceRows.find((r) => r.attendance_status === "checked_in");

  async function markAttendance(mode: "check_in" | "check_out") {
    if (!supabase || !profile || !selectedBooking) {
      onMsg("Select an accepted assignment first.");
      return;
    }
    setBusy(true);
    try {
      const executeRpc = async (locationLabel: string, fallbackNote: string | null) => {
        const { error } = await supabase!.rpc("record_saha_attendance", {
          p_booking_id: selectedBooking,
          p_mode: mode,
          p_location_text: locationLabel,
          p_fallback_reason: fallbackNote,
        });
        if (error) onMsg(error.message);
        else {
          onMsg(mode === "check_in" ? "Shift Checked In securely." : "Shift Checked Out and hours recorded.");
          setFallbackReason("");
          await onRefresh();
        }
        setBusy(false);
      };

      if (navigator.geolocation && !fallbackReason.trim()) {
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            executeRpc(
              `GPS (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`,
              null
            ),
          () => {
            if (!fallbackReason.trim()) {
              onMsg("GPS unavailable/denied. Enter a short manual check-in note below as an approved fallback.");
              setBusy(false);
            } else {
              executeRpc("Manual Fallback (GPS Unavailable)", fallbackReason.trim());
            }
          },
          { enableHighAccuracy: true, timeout: 7000 }
        );
      } else {
        await executeRpc(
          fallbackReason.trim() ? "Manual Check-In Fallback" : "Recorded on Site",
          fallbackReason.trim() || null
        );
      }
    } catch {
      setBusy(false);
    }
  }

  async function submitCorrection(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !profile || !corrForm.booking_id) return;
    const { error } = await supabase.from("attendance_corrections").insert({
      booking_id: corrForm.booking_id,
      attendant_id: profile.attendant_id,
      request_type: corrForm.request_type,
      reason: corrForm.reason.trim(),
      status: "pending",
    });
    if (error) onMsg(`Correction note: ${error.message}`);
    else {
      onMsg("Attendance correction request sent for Coordinator approval. Original logs remain preserved.");
      setCorrForm({ ...corrForm, reason: "" });
      await onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#C46A4E]">Work Hours &amp; Verification</span>
        <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2B28]">Attendance &amp; Shift Logs</h2>
      </div>

      {/* Attendance KPI Strip */}
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="card-soft p-4">
          <span className="text-[#5B6864] block">Today / Active Status</span>
          <span className="font-display text-lg font-bold text-[#1F4E46] mt-1 block">
            {openShift ? `Checked In (${openShift.booking_id})` : "Off Duty"}
          </span>
        </div>
        <div className="card-soft p-4">
          <span className="text-[#5B6864] block">Total Logged Hours</span>
          <span className="font-display text-lg font-bold text-[#1F2B28] mt-1 block">{totalHours.toFixed(1)} hrs</span>
        </div>
        <div className="card-soft p-4">
          <span className="text-[#5B6864] block">Pending Corrections</span>
          <span className="font-display text-lg font-bold text-amber-700 mt-1 block">
            {corrections.filter((c) => c.status === "pending").length}
          </span>
        </div>
      </div>

      {/* Check-In / Check-Out Panel */}
      <section className="card-soft p-6 space-y-4 text-xs">
        <h3 className="font-display text-lg font-semibold text-[#1F2B28]">Shift Check-In &amp; Check-Out</h3>
        <p className="text-[#5B6864]">
          Location is requested strictly at check-in/out events (never tracked continuously). Duplicate check-ins and unverified check-ins are blocked server-side.
        </p>

        {acceptedDuties.length === 0 ? (
          <p className="text-[#5B6864]">Accept a duty assignment first to unlock shift check-in and check-out.</p>
        ) : (
          <div className="space-y-3">
            <select
              value={selectedBooking}
              onChange={(e) => setSelectedBooking(e.target.value)}
              className="w-full h-11 rounded-xl border border-[#D8CFC4] px-3 bg-white font-medium"
            >
              {acceptedDuties.map((d) => (
                <option key={d.booking_id} value={d.booking_id}>
                  {d.booking_id} — {d.service_category} ({d.start_date})
                </option>
              ))}
            </select>
            <input
              value={fallbackReason}
              onChange={(e) => setFallbackReason(e.target.value)}
              placeholder="Optional fallback note if GPS / signal is weak..."
              className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3.5"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => markAttendance("check_in")}
                className="flex-1 min-w-[140px] h-11 rounded-full bg-[#C46A4E] text-white font-semibold flex items-center justify-center gap-2"
              >
                <MapPin className="size-4" /> Check In
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => markAttendance("check_out")}
                className="flex-1 min-w-[140px] h-11 rounded-full bg-[#1F4E46] text-white font-semibold flex items-center justify-center gap-2"
              >
                <Clock className="size-4" /> Check Out
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="grid lg:grid-cols-12 gap-6 text-xs">
        <section className="lg:col-span-7 card-soft p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">Attendance History ({attendanceRows.length})</h3>
          {attendanceRows.length === 0 ? (
            <p className="text-[#5B6864]">No attendance records logged yet.</p>
          ) : (
            <div className="space-y-2">
              {attendanceRows.map((row) => (
                <div key={row.attendance_id} className="rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] p-3 flex justify-between items-center gap-2">
                  <div>
                    <p className="font-mono font-bold text-[#1F4E46]">{row.booking_id}</p>
                    <p className="text-[#5B6864]">
                      In: {row.check_in_time ? new Date(row.check_in_time).toLocaleString("en-IN") : "—"}
                      {row.working_hours ? ` · ${row.working_hours}h` : ""}
                    </p>
                  </div>
                  <SahaStatusBadge status={row.attendance_status} />
                </div>
              ))}
            </div>
          )}
        </section>

        <form onSubmit={submitCorrection} className="lg:col-span-5 card-soft p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">Request Attendance Correction</h3>
          <select
            required
            value={corrForm.booking_id}
            onChange={(e) => setCorrForm({ ...corrForm, booking_id: e.target.value })}
            className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white"
          >
            <option value="">Select Booking...</option>
            {assignments.map((a) => (
              <option key={a.booking_id} value={a.booking_id}>{a.booking_id} ({a.start_date})</option>
            ))}
          </select>
          <select
            value={corrForm.request_type}
            onChange={(e) => setCorrForm({ ...corrForm, request_type: e.target.value })}
            className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white"
          >
            <option value="missed_check_in">Missed Check-In</option>
            <option value="missed_check_out">Missed Check-Out</option>
            <option value="incorrect_time">Incorrect Attendance Time</option>
            <option value="gps_failure">GPS Failure / Indoor Signal Issue</option>
            <option value="network_interruption">Mobile Network Interruption</option>
          </select>
          <textarea
            required
            rows={2}
            value={corrForm.reason}
            onChange={(e) => setCorrForm({ ...corrForm, reason: e.target.value })}
            placeholder="Explain correction details..."
            className="w-full rounded-xl border border-[#D8CFC4] p-3"
          />
          <button type="submit" className="w-full h-10 rounded-full bg-[#1F4E46] text-white font-semibold">
            Submit Correction Request
          </button>
        </form>
      </div>
    </div>
  );
}

export function AvailabilityAndConsentModule({
  profile,
  assignments,
  availabilitySlots,
  locConsent,
  onRefresh,
  onMsg,
}: {
  profile: any;
  assignments: any[];
  availabilitySlots: any[];
  locConsent: any;
  onRefresh: () => Promise<void>;
  onMsg: (msg: string) => void;
}) {
  const [slotForm, setSlotForm] = useState({
    available_date: "",
    start_time: "08:00",
    end_time: "20:00",
    availability_status: "available",
    leave_reason: "",
  });

  async function saveSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !profile || !slotForm.available_date) return;
    // Warn if marking unavailable/leave on a day with confirmed active assignment
    const conflict =
      slotForm.availability_status !== "available" &&
      assignments.some(
        (a) =>
          a.assignment_status === "accepted" &&
          a.start_date === slotForm.available_date &&
          !["completed", "cancelled"].includes(a.booking_status)
      );
    if (conflict) {
      onMsg(
        `Warning: You have a confirmed duty on ${slotForm.available_date}. Availability changes do NOT auto-cancel duties — please also report unavailability under My Assignments.`
      );
      return;
    }

    const { error } = await supabase.from("saha_availability").insert({
      availability_id: `AVL-${Date.now().toString(36).toUpperCase()}`,
      attendant_id: profile.attendant_id,
      available_date: slotForm.available_date,
      start_time: slotForm.start_time,
      end_time: slotForm.end_time,
      availability_status: slotForm.availability_status,
      leave_reason: slotForm.availability_status !== "available" ? slotForm.leave_reason || null : null,
    });
    if (error) onMsg(`Slot save note: ${error.message}`);
    else {
      onMsg(`Schedule entry saved for ${slotForm.available_date}.`);
      setSlotForm({ ...slotForm, available_date: "", leave_reason: "" });
      await onRefresh();
    }
  }

  async function updateConsent(optedIn: boolean, scope: "assignment_only" | "available_and_assignment" | "revoked") {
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
    if (!error) {
      onMsg(optedIn ? `Location consent updated (${scope}).` : "Location tracking consent revoked.");
      await onRefresh();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#C46A4E]">Schedule &amp; Leave</span>
        <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2B28]">Availability &amp; Location Privacy</h2>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 text-xs">
        <form onSubmit={saveSlot} className="lg:col-span-5 card-soft p-6 space-y-3">
          <h3 className="font-display text-lg font-semibold">Add Availability / Planned Leave</h3>
          <input type="date" required value={slotForm.available_date} onChange={(e) => setSlotForm({ ...slotForm, available_date: e.target.value })} className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
          <div className="grid grid-cols-2 gap-2">
            <input type="time" value={slotForm.start_time} onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })} className="h-10 rounded-xl border border-[#D8CFC4] px-3" />
            <input type="time" value={slotForm.end_time} onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })} className="h-10 rounded-xl border border-[#D8CFC4] px-3" />
          </div>
          <select value={slotForm.availability_status} onChange={(e) => setSlotForm({ ...slotForm, availability_status: e.target.value })} className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
            <option value="available">Available for Assignment</option>
            <option value="on_leave">Planned Leave</option>
            <option value="unavailable">Temporary Unavailability</option>
          </select>
          {slotForm.availability_status !== "available" && (
            <input value={slotForm.leave_reason} onChange={(e) => setSlotForm({ ...slotForm, leave_reason: e.target.value })} placeholder="Leave note (optional)" className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
          )}
          <button type="submit" className="w-full h-10 rounded-full bg-[#1F4E46] text-white font-semibold">
            Save Schedule Slot
          </button>
        </form>

        <section className="lg:col-span-7 card-soft p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold">Scheduled Dates &amp; Confirmed Duties</h3>
          {availabilitySlots.length === 0 ? (
            <p className="text-[#5B6864]">No upcoming schedule entries added yet.</p>
          ) : (
            <div className="space-y-2">
              {availabilitySlots.slice(0, 10).map((sl) => (
                <div key={sl.availability_id} className="rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] p-3 flex justify-between items-center">
                  <span>{sl.available_date} · {sl.start_time || "08:00"}–{sl.end_time || "20:00"}</span>
                  <SahaStatusBadge status={sl.availability_status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card-soft p-6 space-y-3 text-xs border-[#1F4E46]/25">
        <h3 className="font-display text-lg font-semibold flex items-center gap-2">
          <Navigation className="size-4 text-[#C46A4E]" /> Privacy-Limited Location Consent
        </h3>
        <p className="text-[#5B6864]">
          Current status: <strong>{locConsent?.is_opted_in ? locConsent.consent_scope.replace(/_/g, " ") : "Off (Private)"}</strong>. Location is never recorded passively in the background.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => updateConsent(true, "assignment_only")} className="rounded-full bg-[#1F4E46] text-white px-4 py-2 font-semibold">
            Active Assignments Only
          </button>
          <button type="button" onClick={() => updateConsent(true, "available_and_assignment")} className="rounded-full border border-[#1F4E46] text-[#1F4E46] px-4 py-2 font-semibold">
            Available + Assignments
          </button>
          {locConsent?.is_opted_in && (
            <button type="button" onClick={() => updateConsent(false, "revoked")} className="rounded-full bg-red-50 text-red-700 px-4 py-2 font-semibold">
              Revoke Consent
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
