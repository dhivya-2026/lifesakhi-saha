import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  GraduationCap,
  MapPin,
  Navigation,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
} from "lucide-react";
import { getSahaCopy, type SahaLanguage } from "../../lib/sahaI18n";
import { SahaEmptyState, SahaStatusBadge } from "./SahaUi";

export type SahaNavId =
  | "dashboard"
  | "assignments"
  | "attendance"
  | "availability"
  | "profile"
  | "verification"
  | "training"
  | "work_history"
  | "earnings"
  | "notifications"
  | "support"
  | "safety"
  | "settings";

export function SahaOverviewSection({
  profile,
  language,
  assignments,
  attendanceRows,
  earnings,
  trainingRows,
  mySkills,
  documents,
  notifications,
  onNavigate,
  onQuickConfirm,
  onQuickCheckIn,
}: {
  profile: any;
  language: SahaLanguage;
  assignments: any[];
  attendanceRows: any[];
  earnings: any[];
  trainingRows: any[];
  mySkills: any[];
  documents: any[];
  notifications: any[];
  onNavigate: (tab: SahaNavId) => void;
  onQuickConfirm: (assignmentId: string) => void;
  onQuickCheckIn: (bookingId: string) => void;
}) {
  const copy = getSahaCopy(language);
  const firstName = (profile?.full_name || "Saha").split(" ")[0];
  const isVerified = profile?.verification_status === "verified";

  const activeOrUpcoming = assignments.filter(
    (a) =>
      !["rejected", "cancelled"].includes(String(a.assignment_status || "").toLowerCase()) &&
      !["completed", "cancelled", "rejected"].includes(String(a.booking_status || "").toLowerCase())
  );
  const completedCount = assignments.filter(
    (a) => String(a.booking_status || "").toLowerCase() === "completed"
  ).length;

  const hoursWorked = attendanceRows.reduce((acc, row) => acc + Number(row.working_hours || 0), 0);
  const pendingEarningsInr = earnings
    .filter((e) => e.payout_status !== "paid")
    .reduce((acc, e) => acc + Number(e.net_payout || 0), 0);

  const completedModules = trainingRows.filter((t) => t.status === "completed").length;
  const trainingPct =
    trainingRows.length > 0 ? Math.round((completedModules / trainingRows.length) * 100) : 0;

  const nextAssignment = activeOrUpcoming[0] || null;
  const unreadNotifs = notifications.filter((n) => !n.read_at);

  const profileChecks = [
    { label: "Personal details complete", done: Boolean(profile?.full_name && profile?.phone && profile?.city), tab: "profile" as SahaNavId },
    { label: "Qualifications & skills declared", done: Boolean(profile?.qualifications || mySkills.length > 0), tab: "training" as SahaNavId },
    { label: "Verification documents submitted", done: documents.length > 0, tab: "verification" as SahaNavId },
    { label: "LifeSakhi Admin Verification", done: isVerified, tab: "verification" as SahaNavId },
  ];
  const completionPct = Math.round(
    (profileChecks.filter((c) => c.done).length / profileChecks.length) * 100
  );

  return (
    <div className="space-y-5">
      {/* 1. Welcome Banner */}
      <section className="rounded-3xl bg-[#1F4E46] text-[#FAF7F2] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#D9A94D]">
            <Sparkles className="size-3.5" /> {profile?.attendant_id || "SAHA WORKSPACE"}
            <SahaStatusBadge status={profile?.verification_status || "pending"} />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            {copy.greeting}, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl leading-relaxed">
            {copy.welcomeSub}
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-xs shrink-0 space-y-1">
          <span className="text-emerald-100/80 block">Profile Readiness</span>
          <div className="flex items-center gap-2">
            <span className="font-display text-xl font-bold text-white">{completionPct}%</span>
            <span className="text-[11px] text-emerald-200">
              {isVerified ? "Ready for Duties" : "Verification Pending"}
            </span>
          </div>
        </div>
      </section>

      {/* 2. Today's / Next Assignment Priority Card */}
      <section aria-label="Next duty">
        {!nextAssignment ? (
          <SahaEmptyState
            icon={<CalendarCheck className="size-6" />}
            title="No upcoming assignment scheduled right now"
            description={
              isVerified
                ? "Keep your availability calendar up to date so Care Coordinators can allocate matching duties near you."
                : "Upload your identity and qualification documents under Verification & Docs so our team can activate your profile."
            }
            action={
              <button
                type="button"
                onClick={() => onNavigate(isVerified ? "availability" : "verification")}
                className="rounded-full bg-[#C46A4E] text-white px-5 py-2.5 text-xs font-semibold"
              >
                {isVerified ? "Update Availability" : "Complete Verification"}
              </button>
            }
          />
        ) : (
          <div className="card-soft p-5 sm:p-6 border-[#C46A4E]/40 bg-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#C46A4E] flex items-center gap-1.5">
                <Clock className="size-3.5" /> Priority Assignment · {nextAssignment.booking_id}
              </span>
              <SahaStatusBadge status={nextAssignment.assignment_status} />
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 text-xs">
                <h2 className="font-display text-xl font-semibold text-[#1F2B28]">
                  {nextAssignment.service_category || "Assigned Care Service"}
                </h2>
                <p className="text-[#5B6864] flex flex-wrap gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5 text-[#1F4E46]" />{" "}
                    {nextAssignment.start_date || "Scheduled"} · {nextAssignment.start_time || "09:00"} (
                    {nextAssignment.duration || "Shift"})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-[#C46A4E]" /> {nextAssignment.city}{" "}
                    {nextAssignment.service_location ? `· ${nextAssignment.service_location}` : ""}
                  </span>
                </p>
                {nextAssignment.special_requirements && (
                  <p className="text-[#1F2B28] bg-[#FAF7F2] rounded-xl px-3 py-2 border border-[#E8E2D9]">
                    <strong>Reporting Instructions:</strong> {nextAssignment.special_requirements}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 shrink-0 text-xs">
                {nextAssignment.assignment_status === "offered" && (
                  <button
                    type="button"
                    onClick={() => onQuickConfirm(nextAssignment.assignment_id)}
                    className="rounded-full bg-[#1F4E46] text-white px-4 py-2.5 font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="size-4" /> {copy.confirmDuty}
                  </button>
                )}
                {nextAssignment.assignment_status === "accepted" && (
                  <button
                    type="button"
                    onClick={() => onQuickCheckIn(nextAssignment.booking_id)}
                    className="rounded-full bg-[#C46A4E] text-white px-4 py-2.5 font-semibold inline-flex items-center gap-1.5"
                  >
                    <MapPin className="size-4" /> {copy.checkIn}
                  </button>
                )}
                {nextAssignment.assignment_status === "accepted" && nextAssignment.service_location && (
                  <a
                    href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(`${nextAssignment.service_location}, ${nextAssignment.city}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-[#D8CFC4] bg-white px-4 py-2.5 font-semibold text-[#1F4E46] inline-flex items-center gap-1.5"
                  >
                    <Navigation className="size-3.5" /> Map
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate("assignments")}
                  className="rounded-full border border-[#D8CFC4] bg-white px-4 py-2.5 font-semibold text-[#1F2B28]"
                >
                  Details &amp; Checklist
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. Five Key KPI Cards */}
      <section aria-label="Workforce metrics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button type="button" onClick={() => onNavigate("assignments")} className="card-soft p-4 text-left hover:border-[#1F4E46]/45">
          <span className="text-[11px] font-semibold text-[#5B6864] block">Upcoming Duties</span>
          <span className="font-display text-2xl font-bold text-[#1F2B28] mt-1 block">{activeOrUpcoming.length}</span>
        </button>
        <button type="button" onClick={() => onNavigate("work_history")} className="card-soft p-4 text-left hover:border-[#1F4E46]/45">
          <span className="text-[11px] font-semibold text-[#5B6864] block">Completed Services</span>
          <span className="font-display text-2xl font-bold text-emerald-800 mt-1 block">{completedCount}</span>
        </button>
        <button type="button" onClick={() => onNavigate("attendance")} className="card-soft p-4 text-left hover:border-[#1F4E46]/45">
          <span className="text-[11px] font-semibold text-[#5B6864] block">Hours Worked</span>
          <span className="font-display text-2xl font-bold text-[#1F4E46] mt-1 block">{hoursWorked.toFixed(1)}h</span>
        </button>
        <button type="button" onClick={() => onNavigate("earnings")} className="card-soft p-4 text-left hover:border-[#1F4E46]/45">
          <span className="text-[11px] font-semibold text-[#5B6864] block">Pending Earnings</span>
          <span className="font-display text-2xl font-bold text-[#C46A4E] mt-1 block">₹{pendingEarningsInr.toLocaleString("en-IN")}</span>
        </button>
        <button type="button" onClick={() => onNavigate("training")} className="card-soft p-4 text-left col-span-2 sm:col-span-1 hover:border-[#1F4E46]/45">
          <span className="text-[11px] font-semibold text-[#5B6864] block">Training Progress</span>
          <span className="font-display text-2xl font-bold text-[#1F2B28] mt-1 block">{trainingPct}%</span>
        </button>
      </section>

      {/* 4. Quick Actions Grid (large touch targets) */}
      <section aria-label="Quick actions" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
        {[
          { id: "assignments" as SahaNavId, label: copy.assignments, icon: CalendarCheck, color: "text-[#1F4E46]" },
          { id: "attendance" as SahaNavId, label: "Mark Attendance", icon: Clock, color: "text-[#C46A4E]" },
          { id: "availability" as SahaNavId, label: "Update Availability", icon: Calendar, color: "text-[#1F4E46]" },
          { id: "earnings" as SahaNavId, label: "View Earnings", icon: Wallet, color: "text-emerald-700" },
          { id: "training" as SahaNavId, label: "Access Training", icon: GraduationCap, color: "text-[#1F4E46]" },
          { id: "safety" as SahaNavId, label: copy.safety, icon: ShieldCheck, color: "text-red-700" },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onNavigate(q.id)}
              className="card-soft p-3.5 flex flex-col items-start gap-2 hover:border-[#1F4E46]/45 transition-colors"
            >
              <Icon className={`size-5 ${q.color}`} />
              <span className="font-semibold text-[#1F2B28]">{q.label}</span>
            </button>
          );
        })}
      </section>

      {/* 5. Profile Completion & Notifications Summary */}
      <div className="grid lg:grid-cols-12 gap-5 text-xs">
        <section className="lg:col-span-6 card-soft p-5 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#1F2B28] flex items-center gap-2">
            <UserCheck className="size-4.5 text-[#1F4E46]" /> Onboarding &amp; Profile Checklist
          </h2>
          <ul className="space-y-2">
            {profileChecks.map((item) => (
              <li key={item.label} className="flex items-center justify-between rounded-xl bg-[#FAF7F2] px-3.5 py-2.5">
                <span className="flex items-center gap-2 font-medium text-[#1F2B28]">
                  {item.done ? (
                    <CheckCircle2 className="size-4 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertCircle className="size-4 text-amber-600 shrink-0" />
                  )}
                  {item.label}
                </span>
                {!item.done && (
                  <button
                    type="button"
                    onClick={() => onNavigate(item.tab)}
                    className="font-semibold text-[#C46A4E] inline-flex items-center gap-0.5 hover:underline"
                  >
                    Fix <ArrowRight className="size-3" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-6 card-soft p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#1F2B28] flex items-center gap-2">
              <Bell className="size-4.5 text-[#C46A4E]" /> Important Reminders ({unreadNotifs.length})
            </h2>
            <button type="button" onClick={() => onNavigate("notifications")} className="font-semibold text-[#1F4E46] hover:underline">
              All Alerts &rarr;
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF7F2] p-4 text-[#5B6864]">
              New assignment alerts, verification outcomes, training reminders, and settlement notifications appear here.
            </div>
          ) : (
            <ul className="space-y-2">
              {notifications.slice(0, 4).map((n) => (
                <li key={n.id} className="rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 flex justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#1F2B28]">{n.title}</p>
                    <p className="text-[#5B6864] line-clamp-1">{n.body}</p>
                  </div>
                  <Award className="size-4 text-[#1F4E46] shrink-0" />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
