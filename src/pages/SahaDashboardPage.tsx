import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  Bell,
  Calendar,
  CalendarCheck,
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Home,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UserCircle2,
  Wallet,
  WifiOff,
  X,
} from "lucide-react";
import { SAHA_APP_CONFIG, supabase } from "../lib/supabase";
import { getSahaCopy, SAHA_LANGUAGES, type SahaLanguage } from "../lib/sahaI18n";
import {
  cacheNonSensitiveAssignments,
  clearSahaLocalCache,
  getQueuedChecklists,
  readCachedAssignments,
  removeQueuedChecklist,
  type QueuedChecklistItem,
} from "../lib/sahaOffline";
import { ChangePasswordModal } from "../components/ChangePasswordModal";
import { SahaDashboardSkeleton, SahaStatusBadge } from "../components/saha/SahaUi";
import { SahaOverviewSection, type SahaNavId } from "../components/saha/SahaOverviewSection";
import {
  AssignmentsModule,
  AttendanceModule,
  AvailabilityAndConsentModule,
} from "../components/saha/AssignmentsAndAttendanceModule";
import {
  SahaProfileAndIdModule,
  TrainingAndSkillsModule,
  VerificationAndDocsModule,
} from "../components/saha/ProfileIdAndTrainingModule";
import {
  EarningsModule,
  SafetySupportNotificationsModule,
} from "../components/saha/FinancesSafetyAndSupportModule";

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

const LANG_KEY = "lifesakhi_saha_lang_v1";

export function SahaDashboardPage() {
  const navigate = useNavigate();
  const [userId, setUserId] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [profileId, setProfileId] = useState("");
  const [profile, setProfile] = useState<any>(null);
  const [affiliation, setAffiliation] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [attendanceRows, setAttendanceRows] = useState<any[]>([]);
  const [corrections, setCorrections] = useState<any[]>([]);
  const [checklists, setChecklists] = useState<any[]>([]);
  const [checklistResponses, setChecklistResponses] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [skillsCatalog, setSkillsCatalog] = useState<any[]>([]);
  const [mySkills, setMySkills] = useState<any[]>([]);
  const [trainingRows, setTrainingRows] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [availabilitySlots, setAvailabilitySlots] = useState<any[]>([]);
  const [locConsent, setLocConsent] = useState<any>(null);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  const [tab, setTab] = useState<SahaNavId>("dashboard");
  const [safetyBookingId, setSafetyBookingId] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [queuedChecklists, setQueuedChecklists] = useState<QueuedChecklistItem[]>(() =>
    getQueuedChecklists()
  );
  const [language, setLanguage] = useState<SahaLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === "ta" || saved === "kn" || saved === "te" || saved === "ml" || saved === "en") {
        return saved;
      }
    } catch {
      // ignore
    }
    return "en";
  });

  const copy = getSahaCopy(language);

  function updateLanguage(next: SahaLanguage) {
    setLanguage(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
    if (supabase && profile?.attendant_id) {
      supabase
        .from("saha_profiles")
        .update({ preferred_language: next })
        .eq("attendant_id", profile.attendant_id);
    }
  }

  async function flushOfflineQueue() {
    if (!supabase || !navigator.onLine) return;
    const queue = getQueuedChecklists();
    if (queue.length === 0) return;
    let synced = 0;
    for (const q of queue) {
      const { error } = await supabase.from("checklist_responses").insert({
        booking_id: q.booking_id,
        attendant_id: q.attendant_id,
        checklist_item_id: q.checklist_item_id,
        item_label: q.item_label,
        completed: true,
      });
      if (!error) {
        removeQueuedChecklist(q.id);
        synced++;
      }
    }
    setQueuedChecklists(getQueuedChecklists());
    if (synced > 0) {
      setStatusMsg(`Synchronised ${synced} offline checklist step(s) with LifeSakhi server.`);
      await loadSahaData();
    }
  }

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
    setUserEmail(user.email || "");

    const [{ data: prof }, { data: saha }, { data: cat }] = await Promise.all([
      client.from("profiles").select("id").eq("auth_user_id", user.id).maybeSingle(),
      client.from("saha_profiles").select("*").eq("auth_user_id", user.id).maybeSingle(),
      client.from("skills_catalogue").select("*").eq("is_active", true).order("display_name"),
    ]);

    setProfileId(prof?.id || "");
    setProfile(saha);
    if (saha?.preferred_language && ["en", "ta", "kn", "te", "ml"].includes(saha.preferred_language)) {
      setLanguage(saha.preferred_language as SahaLanguage);
    }
    setSkillsCatalog(cat || []);

    if (saha) {
      const [
        { data: rpcAsn },
        { data: rawAsn },
        { data: attData },
        { data: cl },
        { data: clResp },
        { data: earn },
        { data: sk },
        { data: trData },
        { data: docsData },
        { data: slots },
        { data: lc },
        { data: aff },
        { data: incData },
        { data: notifs },
        { data: tkts },
        { data: corrData },
      ] = await Promise.all([
        client.rpc("get_saha_assignments"),
        client.from("booking_assignments").select("*").eq("attendant_id", saha.attendant_id).order("assigned_at", { ascending: false }),
        client.from("attendance").select("*").eq("attendant_id", saha.attendant_id).order("check_in_time", { ascending: false }).limit(50),
        client.from("service_checklists").select("*").order("step_order"),
        client.from("checklist_responses").select("*").eq("attendant_id", saha.attendant_id),
        client.from("saha_earnings").select("*").eq("attendant_id", saha.attendant_id).order("created_at", { ascending: false }),
        client.from("saha_skills").select("*").eq("attendant_id", saha.attendant_id),
        client.from("saha_training").select("*").eq("attendant_id", saha.attendant_id).order("enrolled_at", { ascending: false }),
        client.from("saha_documents").select("*").eq("attendant_id", saha.attendant_id).order("uploaded_at", { ascending: false }),
        client.from("saha_availability").select("*").eq("attendant_id", saha.attendant_id).order("available_date", { ascending: true }),
        client.from("saha_location_consents").select("*").eq("attendant_id", saha.attendant_id).maybeSingle(),
        client.from("partner_workforce_affiliations").select("*, organisations(name)").eq("attendant_id", saha.attendant_id).eq("affiliation_status", "active").maybeSingle(),
        client.from("incidents").select("*").eq("reported_by", user.id).order("created_at", { ascending: false }),
        prof?.id
          ? client.from("notifications").select("*").eq("recipient_profile_id", prof.id).order("created_at", { ascending: false }).limit(40)
          : Promise.resolve({ data: [] as any[] }),
        prof?.id
          ? client.from("support_tickets").select("*").eq("profile_id", prof.id).order("created_at", { ascending: false })
          : Promise.resolve({ data: [] as any[] }),
        client.from("attendance_corrections").select("*").eq("attendant_id", saha.attendant_id).order("created_at", { ascending: false }),
      ]);

      const mergedAsn = Array.isArray(rpcAsn) && rpcAsn.length > 0 ? rpcAsn : rawAsn || [];
      setAssignments(mergedAsn);
      cacheNonSensitiveAssignments(mergedAsn);
      setAttendanceRows(attData || []);
      setChecklists(cl || []);
      setChecklistResponses(clResp || []);
      setEarnings(earn || []);
      setMySkills(sk || []);
      setTrainingRows(trData || []);
      setDocuments(docsData || []);
      setAvailabilitySlots(slots || []);
      setLocConsent(lc || null);
      setAffiliation(aff || null);
      setIncidents(incData || []);
      setNotifications(notifs || []);
      setTickets(tkts || []);
      setCorrections(corrData || []);
    } else if (!navigator.onLine) {
      setAssignments(readCachedAssignments());
    }
  }

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      flushOfflineQueue();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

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
      setStatusMsg(`Availability updated as "${nextState.replace(/_/g, " ")}".`);
      await loadSahaData();
    }
  }

  async function quickConfirmAssignment(assignmentId: string) {
    if (!supabase) return;
    const { error } = await supabase.rpc("respond_to_assignment", {
      p_assignment_id: assignmentId,
      p_decision: "accepted",
      p_reason: null,
    });
    if (error) setStatusMsg(error.message);
    else {
      setStatusMsg("Duty confirmed!");
      await loadSahaData();
    }
  }

  async function quickCheckIn(bookingId: string) {
    if (!supabase) return;
    const { error } = await supabase.rpc("record_saha_attendance", {
      p_booking_id: bookingId,
      p_mode: "check_in",
      p_location_text: "Quick Check-In from Dashboard",
      p_fallback_reason: null,
    });
    if (error) setStatusMsg(error.message);
    else {
      setStatusMsg(`Checked in to ${bookingId}.`);
      await loadSahaData();
    }
  }

  async function handleSignOut() {
    clearSahaLocalCache();
    if (supabase) await supabase.auth.signOut();
    navigate("/login");
  }

  const isVerified = canAcceptOperationalShifts(profile?.verification_status);
  const unreadNotifs = notifications.filter((n) => !n.read_at).length;
  const initials = (profile?.full_name || "S")
    .split(" ")
    .map((p: string) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const navGroups: Array<{
    label: string;
    items: Array<{ id: SahaNavId; label: string; icon: React.ElementType; badge?: number }>;
  }> = [
    {
      label: "MY WORK",
      items: [
        { id: "dashboard", label: copy.dashboard, icon: LayoutDashboard },
        { id: "assignments", label: copy.assignments, icon: CalendarCheck, badge: assignments.length },
        { id: "attendance", label: copy.attendance, icon: Clock },
        { id: "availability", label: copy.availability, icon: Calendar },
      ],
    },
    {
      label: "MY PROFESSIONAL JOURNEY",
      items: [
        { id: "profile", label: copy.profile, icon: UserCircle2 },
        { id: "verification", label: copy.verification, icon: FileText, badge: documents.length },
        { id: "training", label: copy.training, icon: GraduationCap },
        { id: "work_history", label: copy.workHistory, icon: Award },
      ],
    },
    {
      label: "MY FINANCES",
      items: [{ id: "earnings", label: copy.earnings, icon: Wallet }],
    },
    {
      label: "SUPPORT",
      items: [
        { id: "notifications", label: copy.notifications, icon: Bell, badge: unreadNotifs },
        { id: "safety", label: copy.safety, icon: ShieldAlert },
        { id: "support", label: copy.support, icon: LifeBuoy, badge: tickets.length },
      ],
    },
    {
      label: "ACCOUNT",
      items: [{ id: "settings", label: copy.settings, icon: Settings }],
    },
  ];

  function selectTab(next: SahaNavId) {
    setTab(next);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F2B28] flex flex-col pb-16 md:pb-0">
      {/* Compact Branded Header */}
      <header className="bg-[#1F4E46] text-[#FAF7F2] px-4 sm:px-6 py-3 border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Open workspace navigation"
              className="md:hidden size-9 rounded-xl bg-white/10 grid place-items-center text-white shrink-0"
            >
              {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
            <div className="size-9 rounded-full bg-white/15 border border-white/25 grid place-items-center font-display font-bold text-base shrink-0">
              L
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <a href={SAHA_APP_CONFIG.websiteUrl} className="font-display text-base sm:text-lg font-semibold hover:underline">
                  LifeSakhi <span className="text-emerald-200/70 font-normal">|</span> Saha
                </a>
                <SahaStatusBadge status={profile?.verification_status || "pending"} />
              </div>
              <p className="text-[11px] text-emerald-100/90 truncate">
                {profile?.full_name || "Saha Companion"} · {profile?.city || "South India"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
            <select
              value={language}
              onChange={(e) => updateLanguage(e.target.value as SahaLanguage)}
              aria-label="Select language"
              className="hidden sm:block h-8 rounded-full bg-white/10 border border-white/20 text-white text-[11px] font-semibold px-2.5"
            >
              {SAHA_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="text-[#1F2B28]">
                  {l.native}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => selectTab("safety")}
              aria-label="Safety Centre"
              title="Safety Centre & Emergency Helpline"
              className="size-9 rounded-full bg-red-600 hover:bg-red-700 grid place-items-center text-white"
            >
              <ShieldAlert className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => selectTab("notifications")}
              aria-label={`Notifications (${unreadNotifs} unread)`}
              className="relative size-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center text-white"
            >
              <Bell className="size-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-[#C46A4E] text-white text-[10px] font-bold grid place-items-center px-1">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                aria-label="Open Saha profile menu"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 pl-1.5 pr-2.5 py-1 text-xs font-semibold text-white"
              >
                <span className="size-7 rounded-full bg-[#C46A4E] grid place-items-center text-[11px] font-bold">
                  {initials}
                </span>
                <ChevronDown className="size-3.5 hidden sm:inline" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#E8E2D9] bg-white text-[#1F2B28] shadow-xl py-2 z-40 text-xs">
                  <div className="px-4 py-2 border-b border-[#F2ECE4]">
                    <p className="font-semibold truncate">{profile?.full_name || "Saha Companion"}</p>
                    <p className="text-[11px] text-[#5B6864]">{profile?.attendant_id || "SAHA"}</p>
                  </div>
                  <div className="px-4 py-2 border-b border-[#F2ECE4]">
                    <label className="text-[10px] font-bold uppercase text-[#5B6864] block mb-1">
                      Current Status
                    </label>
                    <select
                      value={profile?.availability_status || "unavailable"}
                      onChange={(e) => handleAvailabilityChange(e.target.value)}
                      className="w-full h-8 rounded-lg border border-[#D8CFC4] px-2 bg-[#FAF7F2] font-semibold capitalize"
                    >
                      {SAHA_AVAILABILITY_STATES.map((st) => (
                        <option key={st} value={st}>{st.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                  </div>
                  <button type="button" onClick={() => selectTab("profile")} className="w-full px-4 py-2.5 text-left hover:bg-[#FAF7F2] flex items-center gap-2">
                    <UserCircle2 className="size-4 text-[#1F4E46]" /> Profile &amp; Digital Saha ID
                  </button>
                  <button type="button" onClick={() => selectTab("settings")} className="w-full px-4 py-2.5 text-left hover:bg-[#FAF7F2] flex items-center gap-2">
                    <Settings className="size-4 text-[#1F4E46]" /> Language &amp; Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setPwModalOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-[#FAF7F2] flex items-center gap-2"
                  >
                    <KeyRound className="size-4 text-[#1F4E46]" /> Change Password
                  </button>
                  <a href={SAHA_APP_CONFIG.websiteUrl} className="w-full px-4 py-2.5 text-left hover:bg-[#FAF7F2] flex items-center gap-2 text-[#1F4E46]">
                    <ExternalLink className="size-4" /> Visit LifeSakhi
                  </a>
                  <div className="border-t border-[#F2ECE4] mt-1 pt-1">
                    <button type="button" onClick={handleSignOut} className="w-full px-4 py-2.5 text-left hover:bg-red-50 text-red-700 font-semibold flex items-center gap-2">
                      <LogOut className="size-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <ChangePasswordModal open={pwModalOpen} onClose={() => setPwModalOpen(false)} />

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/40" onClick={() => setMobileMenuOpen(false)}>
          <div className="w-72 max-w-[85vw] h-full bg-white border-r border-[#E8E2D9] p-4 overflow-y-auto space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#F2ECE4] pb-3">
              <span className="font-display text-lg font-semibold text-[#1F4E46]">LifeSakhi | Saha</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="text-xs text-[#5B6864]">Close</button>
            </div>
            {navGroups.map((grp) => (
              <div key={grp.label} className="space-y-1">
                <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[#C46A4E]">{grp.label}</p>
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${
                        tab === item.id ? "bg-[#1F4E46] text-white" : "text-[#1F2B28] hover:bg-[#FAF7F2]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5"><Icon className="size-4" /> {item.label}</span>
                      {typeof item.badge === "number" && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EDE0D4] text-[#1F2B28]">{item.badge}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div
        className={`max-w-7xl w-full mx-auto flex-1 px-4 sm:px-6 py-6 grid gap-6 ${
          sidebarCollapsed ? "md:grid-cols-[76px_1fr]" : "md:grid-cols-[248px_1fr]"
        }`}
      >
        {/* Collapsible Desktop Sidebar */}
        <aside className="hidden md:block space-y-4">
          <div className="card-soft p-2.5 space-y-4">
            <div className="flex items-center justify-between px-2 pt-1">
              {!sidebarCollapsed && (
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#5B6864]">Workspace</span>
              )}
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="size-7 rounded-lg hover:bg-[#FAF7F2] grid place-items-center text-[#5B6864] ml-auto"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
              </button>
            </div>

            <nav aria-label="Saha workspace navigation" className="space-y-4">
              {navGroups.map((grp) => (
                <div key={grp.label} className="space-y-1">
                  {!sidebarCollapsed && (
                    <p className="px-2.5 text-[10px] font-bold uppercase tracking-widest text-[#C46A4E]">
                      {grp.label}
                    </p>
                  )}
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectTab(item.id)}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`w-full flex items-center ${
                          sidebarCollapsed ? "justify-center" : "justify-between"
                        } gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                          active ? "bg-[#1F4E46] text-white" : "text-[#1F2B28] hover:bg-[#FAF7F2]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon className="size-4 shrink-0" />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </span>
                        {!sidebarCollapsed && typeof item.badge === "number" && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full ${
                              active ? "bg-white/20 text-white" : "bg-[#EDE0D4] text-[#1F2B28]"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </aside>

        <main className="space-y-5 min-w-0">
          {!isOnline && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-950 flex items-center gap-2">
              <WifiOff className="size-4 shrink-0 text-amber-700" />
              <span>
                Offline Mode: Viewing cached non-sensitive assignments. Queued checklist actions ({queuedChecklists.length}) remain Pending Sync until network reconnects.
              </span>
            </div>
          )}

          {!loading && !isVerified && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start justify-between gap-3 text-xs text-amber-950">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="size-5 shrink-0 text-amber-700" />
                <div>
                  <strong>Verification Status: {profile?.verification_status || "pending"}</strong>
                  <p className="mt-0.5">Upload your ID and qualification certificates to unlock verified assignments.</p>
                </div>
              </div>
              <button type="button" onClick={() => selectTab("verification")} className="rounded-full bg-amber-800 text-white px-3.5 py-1.5 font-semibold shrink-0">
                Verify Docs
              </button>
            </div>
          )}

          {statusMsg && (
            <div className="rounded-2xl bg-[#E8F1EE] border border-[#1F4E46]/25 px-4 py-3 text-xs font-medium text-[#1F4E46] flex justify-between items-center">
              <span>{statusMsg}</span>
              <button type="button" onClick={() => setStatusMsg(null)} className="underline text-[11px]">Dismiss</button>
            </div>
          )}

          {loading ? (
            <SahaDashboardSkeleton />
          ) : (
            <>
              {tab === "dashboard" && (
                <SahaOverviewSection
                  profile={profile}
                  language={language}
                  assignments={assignments}
                  attendanceRows={attendanceRows}
                  earnings={earnings}
                  trainingRows={trainingRows}
                  mySkills={mySkills}
                  documents={documents}
                  notifications={notifications}
                  onNavigate={selectTab}
                  onQuickConfirm={quickConfirmAssignment}
                  onQuickCheckIn={quickCheckIn}
                />
              )}

              {tab === "assignments" && (
                <AssignmentsModule
                  profile={profile}
                  assignments={assignments}
                  checklists={checklists}
                  checklistResponses={checklistResponses}
                  isOnline={isOnline}
                  queuedChecklists={queuedChecklists}
                  onQueueChange={setQueuedChecklists}
                  onRefresh={loadSahaData}
                  onMsg={setStatusMsg}
                  onOpenSafetyForBooking={(bk) => {
                    setSafetyBookingId(bk);
                    selectTab("safety");
                  }}
                />
              )}

              {tab === "attendance" && (
                <AttendanceModule
                  profile={profile}
                  assignments={assignments}
                  attendanceRows={attendanceRows}
                  corrections={corrections}
                  onRefresh={loadSahaData}
                  onMsg={setStatusMsg}
                />
              )}

              {tab === "availability" && (
                <AvailabilityAndConsentModule
                  profile={profile}
                  assignments={assignments}
                  availabilitySlots={availabilitySlots}
                  locConsent={locConsent}
                  onRefresh={loadSahaData}
                  onMsg={setStatusMsg}
                />
              )}

              {tab === "profile" && (
                <SahaProfileAndIdModule
                  profile={profile}
                  mySkills={mySkills}
                  affiliation={affiliation}
                  onRefresh={loadSahaData}
                  onMsg={setStatusMsg}
                />
              )}

              {tab === "verification" && (
                <VerificationAndDocsModule
                  profile={profile}
                  documents={documents}
                  onRefresh={loadSahaData}
                  onMsg={setStatusMsg}
                />
              )}

              {(tab === "training" || tab === "work_history") && (
                <TrainingAndSkillsModule
                  profile={profile}
                  skillsCatalog={skillsCatalog}
                  mySkills={mySkills}
                  trainingRows={trainingRows}
                  assignments={assignments}
                  attendanceRows={attendanceRows}
                  mode={tab}
                  onRefresh={loadSahaData}
                  onMsg={setStatusMsg}
                />
              )}

              {tab === "earnings" && <EarningsModule earnings={earnings} />}

              {(tab === "safety" || tab === "support" || tab === "notifications" || tab === "settings") && (
                <SafetySupportNotificationsModule
                  view={tab}
                  userId={userId}
                  profileId={profileId}
                  userEmail={userEmail}
                  assignments={assignments}
                  incidents={incidents}
                  tickets={tickets}
                  notifications={notifications}
                  language={language}
                  initialBookingId={safetyBookingId}
                  onChangeLanguage={updateLanguage}
                  onClearOfflineCache={() => {
                    clearSahaLocalCache();
                    setQueuedChecklists([]);
                    setStatusMsg("Cached local offline schedule and pending queue cleared.");
                  }}
                  onOpenPasswordModal={() => setPwModalOpen(true)}
                  onSignOut={handleSignOut}
                  onRefresh={loadSahaData}
                  onMsg={setStatusMsg}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile 5-Destination Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#E8E2D9] px-2 py-1.5 grid grid-cols-5 gap-1 text-[10px] font-semibold"
      >
        <button type="button" onClick={() => selectTab("dashboard")} className={`flex flex-col items-center py-1 ${tab === "dashboard" ? "text-[#1F4E46]" : "text-[#5B6864]"}`}>
          <Home className="size-4 mb-0.5" /> Home
        </button>
        <button type="button" onClick={() => selectTab("assignments")} className={`flex flex-col items-center py-1 ${tab === "assignments" ? "text-[#1F4E46]" : "text-[#5B6864]"}`}>
          <CalendarCheck className="size-4 mb-0.5" /> My Work
        </button>
        <button type="button" onClick={() => selectTab("availability")} className="flex flex-col items-center justify-center rounded-xl bg-[#C46A4E] text-white py-1 shadow-xs">
          <Calendar className="size-4 mb-0.5" /> Schedule
        </button>
        <button type="button" onClick={() => selectTab("earnings")} className={`flex flex-col items-center py-1 ${tab === "earnings" ? "text-[#1F4E46]" : "text-[#5B6864]"}`}>
          <Wallet className="size-4 mb-0.5" /> Earnings
        </button>
        <button type="button" onClick={() => selectTab("profile")} className={`flex flex-col items-center py-1 ${tab === "profile" ? "text-[#1F4E46]" : "text-[#5B6864]"}`}>
          <UserCircle2 className="size-4 mb-0.5" /> Profile
        </button>
      </nav>
    </div>
  );
}
