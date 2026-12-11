import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Download,
  Globe,
  KeyRound,
  LifeBuoy,
  LogOut,
  Phone,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { SAHA_LANGUAGES, type SahaLanguage } from "../../lib/sahaI18n";
import { SahaEmptyState, SahaStatusBadge } from "./SahaUi";

export function EarningsModule({ earnings }: { earnings: any[] }) {
  const sum = (pred: (e: any) => boolean) =>
    earnings.filter(pred).reduce((acc, e) => acc + Number(e.net_payout || 0), 0);

  const totalEarned = sum(() => true);
  const paidAmount = sum((e) => e.payout_status === "paid");
  const pendingAmount = sum((e) => e.payout_status !== "paid");
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const thisMonthEarned = sum((e) => String(e.created_at || "").startsWith(currentMonthKey));

  function exportEarningsCsv() {
    const csv = [
      "Booking ID,Gross INR,Deductions INR,Net Payout INR,Status,Date",
      ...earnings.map((e) =>
        [
          e.booking_id || "",
          e.gross_amount || 0,
          e.deductions || 0,
          e.net_payout || 0,
          e.payout_status,
          e.created_at ? new Date(e.created_at).toLocaleDateString("en-IN") : "",
        ].join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lifesakhi_saha_earnings_statement.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#C46A4E]">Financial Transparency</span>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2B28]">Earnings &amp; Settlements</h2>
        </div>
        {earnings.length > 0 && (
          <button
            type="button"
            onClick={exportEarningsCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F4E46] text-white px-4 py-2 text-xs font-semibold"
          >
            <Download className="size-3.5" /> Download Statement CSV
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="card-soft p-5">
          <span className="text-[#5B6864] block">Total Earnings</span>
          <span className="font-display text-2xl font-bold text-[#1F2B28] mt-1 block">₹{totalEarned.toLocaleString("en-IN")}</span>
        </div>
        <div className="card-soft p-5">
          <span className="text-[#5B6864] block">Current Month</span>
          <span className="font-display text-2xl font-bold text-[#1F4E46] mt-1 block">₹{thisMonthEarned.toLocaleString("en-IN")}</span>
        </div>
        <div className="card-soft p-5">
          <span className="text-[#C46A4E] block">Pending Settlements</span>
          <span className="font-display text-2xl font-bold text-[#C46A4E] mt-1 block">₹{pendingAmount.toLocaleString("en-IN")}</span>
        </div>
        <div className="card-soft p-5 bg-emerald-50 border-emerald-200">
          <span className="text-emerald-800 block">Paid to Date</span>
          <span className="font-display text-2xl font-bold text-emerald-900 mt-1 block">₹{paidAmount.toLocaleString("en-IN")}</span>
        </div>
      </div>

      <section className="card-soft p-6 overflow-x-auto text-xs">
        {earnings.length === 0 ? (
          <SahaEmptyState
            icon={<Wallet className="size-6" />}
            title="No payout statements yet"
            description="Assignment payouts appear here once completed duties are reviewed and approved by LifeSakhi Finance."
          />
        ) : (
          <table className="w-full text-left">
            <thead className="border-b border-[#E8E2D9] text-[#5B6864]">
              <tr><th className="py-2.5">Booking</th><th>Gross</th><th>Deductions</th><th>Net Payout</th><th>Status</th><th>Date</th></tr>
            </thead>
            <tbody>
              {earnings.map((e) => (
                <tr key={e.id} className="border-b border-[#F2ECE4]">
                  <td className="py-3 font-mono font-bold text-[#1F4E46]">{e.booking_id || "—"}</td>
                  <td>₹{Number(e.gross_amount || 0).toLocaleString("en-IN")}</td>
                  <td>₹{Number(e.deductions || 0).toLocaleString("en-IN")}</td>
                  <td className="font-bold">₹{Number(e.net_payout || 0).toLocaleString("en-IN")}</td>
                  <td><SahaStatusBadge status={e.payout_status} /></td>
                  <td className="text-[#5B6864]">{e.paid_at ? new Date(e.paid_at).toLocaleDateString("en-IN") : new Date(e.created_at).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export function SafetySupportNotificationsModule({
  view,
  userId,
  profileId,
  userEmail,
  assignments,
  incidents,
  tickets,
  notifications,
  language,
  initialBookingId = "",
  onChangeLanguage,
  onClearOfflineCache,
  onOpenPasswordModal,
  onSignOut,
  onRefresh,
  onMsg,
}: {
  view: "safety" | "support" | "notifications" | "settings";
  userId: string;
  profileId: string;
  userEmail: string;
  assignments: any[];
  incidents: any[];
  tickets: any[];
  notifications: any[];
  language: SahaLanguage;
  initialBookingId?: string;
  onChangeLanguage: (lang: SahaLanguage) => void;
  onClearOfflineCache: () => void;
  onOpenPasswordModal: () => void;
  onSignOut: () => Promise<void>;
  onRefresh: () => Promise<void>;
  onMsg: (msg: string) => void;
}) {
  const [incForm, setIncForm] = useState({
    booking_id: initialBookingId || assignments[0]?.booking_id || "",
    category: "medical_emergency",
    description: "",
  });
  const [tktForm, setTktForm] = useState({
    category: "assignment_issue",
    booking_id: initialBookingId || "",
    subject: "",
    description: "",
  });
  const [busy, setBusy] = useState(false);

  async function reportIncident(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !incForm.description.trim()) return;
    setBusy(true);
    try {
      const code = `INC-${Date.now().toString(36).toUpperCase()}`;
      const { error } = await supabase.from("incidents").insert({
        incident_code: code,
        booking_id: incForm.booking_id || null,
        reported_by: userId || null,
        reporter_role: "saha_attendant",
        category: incForm.category,
        severity: ["medical_emergency", "fall", "unsafe_condition"].includes(incForm.category) ? "critical" : "high",
        description: incForm.description.trim(),
        status: "open",
      });
      if (error) onMsg(`Incident report note: ${error.message}`);
      else {
        onMsg(`Incident ${code} submitted and escalated to LifeSakhi Safety Desk.`);
        setIncForm({ ...incForm, description: "" });
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !profileId) return;
    setBusy(true);
    try {
      const code = `SHP-${Date.now().toString(36).toUpperCase()}`;
      const { error } = await supabase.from("support_tickets").insert({
        ticket_code: code,
        profile_id: profileId,
        booking_id: tktForm.booking_id || null,
        subject: `[${tktForm.category}] ${tktForm.subject.trim()}`,
        description: tktForm.description.trim(),
      });
      if (error) onMsg(`Support note: ${error.message}`);
      else {
        onMsg(`Support request ${code} created.`);
        setTktForm({ category: "assignment_issue", booking_id: "", subject: "", description: "" });
        await onRefresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    if (!supabase || !profileId) return;
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("recipient_profile_id", profileId)
      .is("read_at", null);
    onMsg("All notifications marked as read.");
    await onRefresh();
  }

  if (view === "safety") {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl bg-red-50 border border-red-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-bold text-red-800 text-sm">
              <ShieldAlert className="size-5" /> 24/7 Emergency &amp; Saha Safety Helpline
            </div>
            <p className="text-red-900">
              In immediate danger or medical crisis, call national emergency <strong>108 / 112</strong> or reach our Women Safety Desk immediately.
            </p>
          </div>
          <a
            href="tel:+918825493949"
            className="inline-flex items-center gap-2 rounded-full bg-red-700 hover:bg-red-800 text-white px-5 py-2.5 font-semibold shrink-0"
          >
            <Phone className="size-4" /> Call Ops Desk: +91 88254 93949
          </a>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 text-xs">
          <form onSubmit={reportIncident} className="lg:col-span-6 card-soft p-6 space-y-3 border-red-200">
            <h2 className="font-display text-lg font-semibold text-red-900 flex items-center gap-2">
              <AlertTriangle className="size-4.5" /> Submit Safety / Workplace Incident
            </h2>
            <select value={incForm.booking_id} onChange={(e) => setIncForm({ ...incForm, booking_id: e.target.value })} className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
              <option value="">General Workplace Safety (No Booking)</option>
              {assignments.map((a) => (
                <option key={a.booking_id} value={a.booking_id}>{a.booking_id} ({a.service_category})</option>
              ))}
            </select>
            <select value={incForm.category} onChange={(e) => setIncForm({ ...incForm, category: e.target.value })} className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
              <option value="medical_emergency">Medical Emergency</option>
              <option value="fall">Care Recipient Fall / Injury</option>
              <option value="unsafe_condition">Unsafe Service Environment</option>
              <option value="harassment">Workplace Harassment</option>
              <option value="delay">Arrival / Travel Emergency</option>
              <option value="dispute">Customer Dispute</option>
            </select>
            <textarea required rows={3} value={incForm.description} onChange={(e) => setIncForm({ ...incForm, description: e.target.value })} placeholder="Describe what happened cleanly. Reports are restricted confidentially to Safety Admins..." className="w-full rounded-xl border border-[#D8CFC4] p-3" />
            <button type="submit" disabled={busy} className="w-full h-11 rounded-full bg-red-700 hover:bg-red-800 text-white font-semibold">
              {busy ? "Submitting..." : "Submit Confidential Safety Report"}
            </button>
          </form>

          <section className="lg:col-span-6 card-soft p-6 space-y-3">
            <h3 className="font-display text-lg font-semibold">Submitted Safety Reports ({incidents.length})</h3>
            {incidents.length === 0 ? (
              <p className="text-[#5B6864]">No safety incidents logged.</p>
            ) : (
              <div className="space-y-2">
                {incidents.map((inc) => (
                  <div key={inc.id} className="rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] p-3 flex justify-between items-start gap-2">
                    <div>
                      <p className="font-mono font-bold text-red-800">{inc.incident_code}</p>
                      <p className="font-medium capitalize">{inc.category.replace(/_/g, " ")}</p>
                      <p className="text-[#5B6864]">{inc.description}</p>
                    </div>
                    <SahaStatusBadge status={inc.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  if (view === "notifications") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-[#1F2B28]">Notifications ({notifications.length})</h2>
          {notifications.some((n) => !n.read_at) && (
            <button type="button" onClick={markAllRead} className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1F4E46]">
              <CheckCheck className="size-4" /> Mark All Read
            </button>
          )}
        </div>
        {notifications.length === 0 ? (
          <SahaEmptyState icon={<Bell className="size-6" />} title="All caught up" description="Duty allocations, schedule reminders, and verification notifications appear here." />
        ) : (
          <div className="space-y-2.5 text-xs">
            {notifications.map((n) => (
              <div key={n.id} className="card-soft p-4 flex justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-[#1F2B28]">{n.title}</p>
                  <p className="text-[#5B6864] mt-0.5">{n.body}</p>
                </div>
                <span className="text-[11px] text-[#5B6864] shrink-0">{new Date(n.created_at).toLocaleDateString("en-IN")}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (view === "settings") {
    return (
      <div className="space-y-6 max-w-xl text-xs">
        <h2 className="font-display text-2xl font-semibold text-[#1F2B28]">Settings &amp; Language</h2>
        <section className="card-soft p-6 space-y-4">
          <div>
            <label className="font-semibold text-[#1F2B28] flex items-center gap-1.5">
              <Globe className="size-4 text-[#1F4E46]" /> App Language
            </label>
            <select
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as SahaLanguage)}
              className="mt-1.5 w-full h-11 rounded-xl border border-[#D8CFC4] bg-white px-3 font-medium"
            >
              {SAHA_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.native} — {l.name}</option>
              ))}
            </select>
          </div>

          <div className="pt-2 border-t border-[#F2ECE4] space-y-2">
            <p className="font-semibold text-[#1F2B28]">Account: {userEmail}</p>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={onOpenPasswordModal} className="inline-flex items-center gap-1.5 rounded-full bg-[#1F4E46] text-white px-4 py-2 font-semibold">
                <KeyRound className="size-3.5" /> Change Password
              </button>
              <button type="button" onClick={onClearOfflineCache} className="rounded-full border border-[#D8CFC4] bg-white px-4 py-2 font-semibold">
                Clear Cached Offline Data
              </button>
              <button type="button" onClick={() => onSignOut()} className="inline-flex items-center gap-1.5 rounded-full border border-red-200 text-red-700 px-4 py-2 font-semibold">
                <LogOut className="size-3.5" /> Sign Out
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl font-semibold text-[#1F2B28]">Help &amp; Support</h2>
      <div className="grid lg:grid-cols-12 gap-6 text-xs">
        <form onSubmit={submitTicket} className="lg:col-span-5 card-soft p-6 space-y-3">
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <LifeBuoy className="size-4 text-[#C46A4E]" /> Contact LifeSakhi Desk
          </h3>
          <select value={tktForm.category} onChange={(e) => setTktForm({ ...tktForm, category: e.target.value })} className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
            <option value="assignment_issue">Assignment / Reporting Help</option>
            <option value="attendance">Attendance Correction Query</option>
            <option value="payment">Payment / Earnings Query</option>
            <option value="verification">Credential Verification Question</option>
            <option value="general">General Support</option>
          </select>
          <input required value={tktForm.subject} onChange={(e) => setTktForm({ ...tktForm, subject: e.target.value })} placeholder="Subject *" className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
          <textarea required rows={3} value={tktForm.description} onChange={(e) => setTktForm({ ...tktForm, description: e.target.value })} placeholder="Describe your question or issue..." className="w-full rounded-xl border border-[#D8CFC4] p-3" />
          <button type="submit" disabled={busy} className="w-full h-10 rounded-full bg-[#1F4E46] text-white font-semibold">
            Submit Ticket
          </button>
        </form>

        <section className="lg:col-span-7 card-soft p-6 space-y-3">
          <h3 className="font-display text-lg font-semibold">Support Requests ({tickets.length})</h3>
          {tickets.length === 0 ? (
            <p className="text-[#5B6864]">No support requests submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {tickets.map((t) => (
                <div key={t.id} className="rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] p-3.5 flex justify-between items-start gap-2">
                  <div>
                    <p className="font-mono font-bold text-[#1F4E46]">{t.ticket_code}</p>
                    <p className="font-semibold">{t.subject}</p>
                    <p className="text-[#5B6864]">{t.description}</p>
                  </div>
                  <SahaStatusBadge status={t.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
