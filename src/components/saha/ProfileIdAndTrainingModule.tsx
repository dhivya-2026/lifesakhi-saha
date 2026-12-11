import { useState } from "react";
import {
  Award,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  QrCode,
  ShieldCheck,
  Upload,
  UserCheck,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { SahaEmptyState, SahaStatusBadge } from "./SahaUi";

export function SahaProfileAndIdModule({
  profile,
  mySkills,
  affiliation,
  onRefresh,
  onMsg,
}: {
  profile: any;
  mySkills: any[];
  affiliation: any;
  onRefresh: () => Promise<void>;
  onMsg: (msg: string) => void;
}) {
  const [form, setForm] = useState({
    full_name: profile?.full_name || "",
    date_of_birth: profile?.date_of_birth || "",
    phone: profile?.phone || "",
    address: profile?.address || "",
    city: profile?.city || "Bengaluru",
    emergency_contact: profile?.emergency_contact || "",
    qualifications: profile?.qualifications || "",
    experience: profile?.experience || "",
    languages: Array.isArray(profile?.languages) ? profile.languages.join(", ") : "",
    preferred_locations: Array.isArray(profile?.preferred_locations)
      ? profile.preferred_locations.join(", ")
      : "",
    professional_bio: profile?.professional_bio || "",
  });
  const [saving, setSaving] = useState(false);

  const isVerified = profile?.verification_status === "verified";
  const verifyPath = `/verify/${encodeURIComponent(profile?.attendant_id || "")}`;
  const fullVerifyUrl =
    typeof window !== "undefined" ? `${window.location.origin}${verifyPath}` : verifyPath;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !profile) return;
    setSaving(true);
    try {
      const richUpdate = {
        full_name: form.full_name.trim(),
        date_of_birth: form.date_of_birth || null,
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city,
        emergency_contact: form.emergency_contact.trim(),
        qualifications: form.qualifications.trim(),
        experience: form.experience.trim(),
        languages: form.languages.split(",").map((s: string) => s.trim()).filter(Boolean),
        preferred_locations: form.preferred_locations.split(",").map((s: string) => s.trim()).filter(Boolean),
        professional_bio: form.professional_bio.trim(),
        updated_at: new Date().toISOString(),
      };
      let { error } = await supabase
        .from("saha_profiles")
        .update(richUpdate)
        .eq("attendant_id", profile.attendant_id);
      if (error) {
        // Fallback before Migration 009
        ({ error } = await supabase
          .from("saha_profiles")
          .update({
            full_name: richUpdate.full_name,
            phone: richUpdate.phone,
            address: richUpdate.address,
            city: richUpdate.city,
            emergency_contact: richUpdate.emergency_contact,
            qualifications: richUpdate.qualifications,
            experience: richUpdate.experience,
            languages: richUpdate.languages,
            updated_at: richUpdate.updated_at,
          })
          .eq("attendant_id", profile.attendant_id));
      }
      if (error) onMsg(`Profile save note: ${error.message}`);
      else {
        onMsg("Professional profile updated cleanly.");
        await onRefresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#C46A4E]">
          Identity &amp; Credentials
        </span>
        <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2B28]">
          My Profile &amp; Digital Saha ID
        </h2>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Digital Saha ID Card */}
        <section className="lg:col-span-5 rounded-3xl bg-[#1F4E46] text-[#FAF7F2] p-6 space-y-5 shadow-sm h-fit">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#D9A94D]">
                LifeSakhi Digital Saha ID
              </span>
              <h3 className="font-display text-xl font-semibold text-white mt-0.5">
                {profile?.full_name || "Saha Companion"}
              </h3>
              <p className="font-mono text-xs text-emerald-200">{profile?.attendant_id || "PENDING"}</p>
            </div>
            <div className="size-11 rounded-2xl bg-white/15 grid place-items-center">
              {isVerified ? <BadgeCheck className="size-6 text-emerald-300" /> : <QrCode className="size-6 text-[#D9A94D]" />}
            </div>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 text-xs space-y-1.5">
            <p><strong>Status:</strong> {isVerified ? "Verified Active Saha" : profile?.verification_status || "Pending Review"}</p>
            <p><strong>City Hub:</strong> {profile?.city || "South India"}</p>
            <p><strong>Qualification:</strong> {profile?.qualifications || "Care Companion"}</p>
            {affiliation?.organisations?.name && (
              <p><strong>Partner Organisation:</strong> {affiliation.organisations.name}</p>
            )}
            {mySkills.filter((s) => s.verification_status === "verified").length > 0 && (
              <p>
                <strong>Verified Skills:</strong>{" "}
                {mySkills
                  .filter((s) => s.verification_status === "verified")
                  .map((s) => s.skill_name)
                  .join(", ")}
              </p>
            )}
          </div>

          {/* QR / Verification Endpoint Controls */}
          <div className="rounded-2xl bg-white text-[#1F2B28] p-4 flex items-center gap-3 text-xs">
            <div className="size-14 rounded-xl bg-[#1F4E46]/10 border border-[#1F4E46]/25 grid place-items-center shrink-0">
              <QrCode className="size-8 text-[#1F4E46]" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-bold">Controlled QR Verification Link</p>
              <p className="text-[11px] text-[#5B6864]">
                Families &amp; coordinators scan this to confirm active ID without viewing phone or private docs.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={verifyPath}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#1F4E46] hover:underline"
                >
                  Open ID Check <ExternalLink className="size-3" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(fullVerifyUrl);
                    onMsg("Public ID verification URL copied.");
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#C46A4E] hover:underline"
                >
                  <Copy className="size-3" /> Copy Link
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Editable Personal & Professional Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 card-soft p-6 space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-[#1F2B28]">Full Name *</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
            </div>
            <div>
              <label className="font-semibold text-[#1F2B28]">Date of Birth</label>
              <input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
            </div>
            <div>
              <label className="font-semibold text-[#1F2B28]">Mobile / WhatsApp</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
            </div>
            <div>
              <label className="font-semibold text-[#1F2B28]">Emergency Contact</label>
              <input value={form.emergency_contact} onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
            </div>
            <div>
              <label className="font-semibold text-[#1F2B28]">Primary City</label>
              <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
                <option>Bengaluru</option><option>Chennai</option><option>Hyderabad</option><option>Coimbatore</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-[#1F2B28]">Qualification Pathway</label>
              <input value={form.qualifications} onChange={(e) => setForm({ ...form, qualifications: e.target.value })} placeholder="GDA / Elderly Care / GNM Nurse" className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-[#1F2B28]">Experience</label>
              <input value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="e.g., 3 years elderly & respite support" className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
            </div>
            <div>
              <label className="font-semibold text-[#1F2B28]">Languages Spoken (comma separated)</label>
              <input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="Tamil, English, Kannada" className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
            </div>
          </div>

          <div>
            <label className="font-semibold text-[#1F2B28]">Preferred Service Areas (comma separated)</label>
            <input value={form.preferred_locations} onChange={(e) => setForm({ ...form, preferred_locations: e.target.value })} placeholder="Indiranagar, Koramangala, Jayanagar" className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
          </div>

          <div>
            <label className="font-semibold text-[#1F2B28]">Residential Address</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
          </div>

          <div>
            <label className="font-semibold text-[#1F2B28]">Professional Summary</label>
            <textarea rows={2} value={form.professional_bio} onChange={(e) => setForm({ ...form, professional_bio: e.target.value })} className="mt-1 w-full rounded-xl border border-[#D8CFC4] p-3" />
          </div>

          <button type="submit" disabled={saving} className="rounded-full bg-[#1F4E46] hover:bg-[#173d36] text-white px-6 py-2.5 font-semibold">
            {saving ? "Saving..." : "Update Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}

export function VerificationAndDocsModule({
  profile,
  documents,
  onRefresh,
  onMsg,
}: {
  profile: any;
  documents: any[];
  onRefresh: () => Promise<void>;
  onMsg: (msg: string) => void;
}) {
  const [docType, setDocType] = useState("identity_proof");
  const [uploading, setUploading] = useState(false);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !supabase || !profile) return;
    setUploading(true);
    try {
      const storagePath = `${profile.attendant_id}/${docType}_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error: stErr } = await supabase.storage.from("saha-documents").upload(storagePath, file);
      if (stErr) {
        onMsg(`Upload note: ${stErr.message}`);
        return;
      }
      const { error: dbErr } = await supabase.from("saha_documents").insert({
        document_id: `SDOC-${Date.now().toString(36).toUpperCase()}`,
        attendant_id: profile.attendant_id,
        document_type: docType,
        storage_path: storagePath,
        verification_status: "submitted",
      });
      if (dbErr) onMsg(`Record note: ${dbErr.message}`);
      else {
        onMsg("Document uploaded securely. LifeSakhi Verification Team will review shortly.");
        await onRefresh();
      }
    } finally {
      setUploading(false);
    }
  }

  async function downloadSigned(storagePath?: string | null) {
    if (!supabase || !storagePath) return;
    const { data, error } = await supabase.storage.from("saha-documents").createSignedUrl(storagePath, 300);
    if (error || !data?.signedUrl) {
      onMsg("Could not generate secure link.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#C46A4E]">Private Verification Vault</span>
        <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2B28]">Verification &amp; Documents ({documents.length})</h2>
      </div>

      {/* 5-Category Verification Tracker */}
      <section className="card-soft p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-bold text-[#1F4E46] flex items-center gap-1.5">
            <ShieldCheck className="size-4" /> Credential Verification Status (Admin Approved Only)
          </span>
          <SahaStatusBadge status={profile?.verification_status || "pending"} />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {["identity", "address", "police", "qualification", "training"].map((cat) => (
            <div key={cat} className="rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] p-3 text-center space-y-1">
              <span className="text-[10px] font-bold uppercase text-[#5B6864] block">{cat}</span>
              <SahaStatusBadge
                status={
                  profile?.verification_breakdown?.[cat] ||
                  (profile?.verification_status === "verified" ? "verified" : "not_submitted")
                }
              />
            </div>
          ))}
        </div>
      </section>

      {/* Upload Bar */}
      <div className="card-soft p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <select value={docType} onChange={(e) => setDocType(e.target.value)} className="h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
          <option value="identity_proof">Identity Proof (Aadhaar / Voter ID / PAN)</option>
          <option value="address_proof">Address Proof</option>
          <option value="police_verification">Police Verification Certificate</option>
          <option value="qualification_certificate">Educational / Nursing Registration</option>
          <option value="training_certificate">Training Completion Certificate</option>
        </select>

        <label className="h-10 rounded-full bg-[#1F4E46] text-white px-5 font-semibold inline-flex items-center gap-2 cursor-pointer">
          <Upload className="size-4" />
          <span>{uploading ? "Uploading..." : "Upload Document (PDF / JPG)"}</span>
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={uploading} onChange={handleUpload} className="sr-only" />
        </label>
      </div>

      {documents.length === 0 ? (
        <SahaEmptyState
          icon={<FileText className="size-6" />}
          title="No documents uploaded yet"
          description="Upload clear copies of your ID, address proof, and qualification certificates using secure private storage."
        />
      ) : (
        <div className="space-y-2.5 text-xs">
          {documents.map((d) => (
            <div key={d.document_id} className="card-soft p-4 flex justify-between items-center gap-3">
              <div>
                <p className="font-semibold text-sm text-[#1F2B28] capitalize">{d.document_type.replace(/_/g, " ")}</p>
                <p className="text-[#5B6864]">Uploaded {new Date(d.uploaded_at).toLocaleDateString("en-IN")}</p>
              </div>
              <div className="flex items-center gap-2">
                <SahaStatusBadge status={d.verification_status} />
                {d.storage_path && (
                  <button
                    type="button"
                    onClick={() => downloadSigned(d.storage_path)}
                    className="rounded-full border border-[#D8CFC4] px-3 py-1.5 font-semibold text-[#1F4E46] inline-flex items-center gap-1"
                  >
                    <Download className="size-3.5" /> Download
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const LEARNING_CATALOG = [
  { id: "elderly-care", title: "Elderly Companionship & Safe Daily Living", scope: "general", duration: "45 mins" },
  { id: "hospital-assistance", title: "Hospital Bedside Conduct & Handover", scope: "general", duration: "40 mins" },
  { id: "hygiene-mobility", title: "Personal Hygiene & Safe Mobility Transfer", scope: "general", duration: "50 mins" },
  { id: "newborn-postnatal", title: "Postnatal & Newborn Comfort Support", scope: "general", duration: "60 mins" },
  { id: "workplace-safety", title: "Workplace Safety, Boundaries & Emergency Escalation", scope: "general", duration: "30 mins" },
  { id: "clinical-nursing", title: "Clinical IV / Wound & Vitals Documentation (Nurse Scope Only)", scope: "clinical", duration: "75 mins" },
];

export function TrainingAndSkillsModule({
  profile,
  skillsCatalog,
  mySkills,
  trainingRows,
  assignments,
  attendanceRows,
  mode,
  onRefresh,
  onMsg,
}: {
  profile: any;
  skillsCatalog: any[];
  mySkills: any[];
  trainingRows: any[];
  assignments: any[];
  attendanceRows: any[];
  mode: "training" | "work_history";
  onRefresh: () => Promise<void>;
  onMsg: (msg: string) => void;
}) {
  const [skillForm, setSkillForm] = useState({
    skill_code: "elderly-companionship",
    competency_level: "experienced",
    issuing_institution: "",
  });

  const isNurseQualified = /(gnm|b\.?sc|nurse|rn|nursing)/i.test(String(profile?.qualifications || ""));

  async function completeModule(mod: (typeof LEARNING_CATALOG)[number]) {
    if (!supabase || !profile) return;
    if (mod.scope === "clinical" && !isNurseQualified) {
      onMsg("Clinical nursing modules are restricted to verified GNM / B.Sc Nursing professionals.");
      return;
    }
    const { error } = await supabase.from("saha_training").insert({
      attendant_id: profile.attendant_id,
      module_name: mod.title,
      provider_name: "LifeSakhi Academy",
      status: "completed",
      completed_at: new Date().toISOString(),
    });
    if (error) onMsg(`Training log note: ${error.message}`);
    else {
      onMsg(`Completed "${mod.title}"!`);
      await onRefresh();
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
        verification_status: "self_declared",
        issuing_institution: skillForm.issuing_institution || null,
      },
      { onConflict: "attendant_id,skill_name" }
    );
    if (error) onMsg(`Skill note: ${error.message}`);
    else {
      onMsg("Skill declared. LifeSakhi Verification Team reviews submitted qualifications.");
      await onRefresh();
    }
  }

  if (mode === "work_history") {
    const completed = assignments.filter((a) => a.booking_status === "completed");
    const totalHours = attendanceRows.reduce((acc, r) => acc + Number(r.working_hours || 0), 0);
    return (
      <div className="space-y-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#C46A4E]">Professional Milestones</span>
          <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2B28]">Work History &amp; Recognition</h2>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 text-xs">
          <div className="card-soft p-5">
            <span className="text-[#5B6864] block">Completed Assignments</span>
            <span className="font-display text-2xl font-bold text-[#1F4E46] mt-1 block">{completed.length}</span>
          </div>
          <div className="card-soft p-5">
            <span className="text-[#5B6864] block">Verified Work Hours</span>
            <span className="font-display text-2xl font-bold text-[#1F2B28] mt-1 block">{totalHours.toFixed(1)} hrs</span>
          </div>
          <div className="card-soft p-5">
            <span className="text-[#5B6864] block">Completed Trainings</span>
            <span className="font-display text-2xl font-bold text-[#C46A4E] mt-1 block">
              {trainingRows.filter((t) => t.status === "completed").length}
            </span>
          </div>
        </div>

        {completed.length === 0 ? (
          <SahaEmptyState
            icon={<UserCheck className="size-6" />}
            title="Completed services appear here"
            description="Every assignment completed cleanly builds your verified LifeSakhi professional track record."
          />
        ) : (
          <div className="space-y-2.5 text-xs">
            {completed.map((c) => (
              <div key={c.assignment_id} className="card-soft p-4 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-[#1F2B28]">{c.service_category}</p>
                  <p className="text-[#5B6864]">{c.city} · {c.start_date} · {c.duration}</p>
                </div>
                <SahaStatusBadge status="completed" />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-[#C46A4E]">Skill Development</span>
        <h2 className="mt-1 font-display text-2xl font-semibold text-[#1F2B28]">Training Modules &amp; Verified Skills</h2>
      </div>

      {/* Verified Badges Earned strictly from real completed training / verified skills */}
      <section className="card-soft p-5 space-y-3 text-xs">
        <h3 className="font-display text-base font-semibold flex items-center gap-2">
          <Award className="size-4.5 text-[#D9A94D]" /> Earned Training &amp; Competency Badges
        </h3>
        {trainingRows.filter((t) => t.status === "completed").length === 0 &&
        mySkills.filter((s) => s.verification_status === "verified").length === 0 ? (
          <p className="text-[#5B6864]">Complete training modules below to unlock verified LifeSakhi skill badges.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {trainingRows
              .filter((t) => t.status === "completed")
              .map((t) => (
                <span key={t.id} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 px-3 py-1 font-semibold">
                  <CheckCircle2 className="size-3.5" /> {t.module_name}
                </span>
              ))}
          </div>
        )}
      </section>

      {/* Learning Modules */}
      <section className="card-soft p-6 space-y-4 text-xs">
        <h3 className="font-display text-lg font-semibold flex items-center gap-2">
          <BookOpen className="size-4.5 text-[#1F4E46]" /> Learning Programmes
        </h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {LEARNING_CATALOG.map((mod) => {
            const done = trainingRows.some((t) => t.module_name === mod.title && t.status === "completed");
            return (
              <div key={mod.id} className="rounded-2xl border border-[#E8E2D9] bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-semibold text-sm text-[#1F2B28]">{mod.title}</span>
                    {done && <SahaStatusBadge status="completed" />}
                  </div>
                  <p className="text-[#5B6864] mt-1">Duration: {mod.duration} · {mod.scope === "clinical" ? "Clinical Scope Only" : "Core Care Module"}</p>
                </div>
                {!done && (
                  <button
                    type="button"
                    onClick={() => completeModule(mod)}
                    className="rounded-full bg-[#1F4E46] text-white px-4 py-2 font-semibold w-fit"
                  >
                    Mark Module Completed
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Declare Skills */}
      <div className="grid lg:grid-cols-12 gap-6 text-xs">
        <form onSubmit={handleAddSkill} className="lg:col-span-5 card-soft p-5 space-y-3">
          <h3 className="font-display text-base font-semibold flex items-center gap-2">
            <GraduationCap className="size-4 text-[#1F4E46]" /> Declare Competency Skill
          </h3>
          <select value={skillForm.skill_code} onChange={(e) => setSkillForm({ ...skillForm, skill_code: e.target.value })} className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
            {(skillsCatalog.length > 0 ? skillsCatalog : [{ skill_code: "elderly-companionship", display_name: "Elderly Companionship" }]).map((sk) => (
              <option key={sk.skill_code} value={sk.skill_code}>{sk.display_name}</option>
            ))}
          </select>
          <select value={skillForm.competency_level} onChange={(e) => setSkillForm({ ...skillForm, competency_level: e.target.value })} className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3 bg-white">
            <option value="foundational">Foundational</option>
            <option value="experienced">Experienced</option>
            <option value="licensed_specialist">Licensed Specialist</option>
          </select>
          <input value={skillForm.issuing_institution} onChange={(e) => setSkillForm({ ...skillForm, issuing_institution: e.target.value })} placeholder="Institution / SHG Centre" className="w-full h-10 rounded-xl border border-[#D8CFC4] px-3" />
          <button type="submit" className="w-full h-10 rounded-full bg-[#1F4E46] text-white font-semibold">
            Submit Skill for Verification
          </button>
        </form>

        <section className="lg:col-span-7 card-soft p-5 space-y-2.5">
          <h3 className="font-display text-base font-semibold">Your Declared Skills ({mySkills.length})</h3>
          {mySkills.length === 0 ? (
            <p className="text-[#5B6864]">No skills submitted yet.</p>
          ) : (
            mySkills.map((sk) => (
              <div key={sk.id} className="rounded-xl bg-[#FAF7F2] border border-[#EDE0D4] p-3 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-[#1F2B28]">{sk.skill_name}</p>
                  <p className="text-[#5B6864]">{sk.competency_level} {sk.issuing_institution ? `· ${sk.issuing_institution}` : ""}</p>
                </div>
                <SahaStatusBadge status={sk.verification_status} />
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
