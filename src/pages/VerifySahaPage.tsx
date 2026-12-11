import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { BadgeCheck, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { SAHA_APP_CONFIG, supabase } from "../lib/supabase";

export function VerifySahaPage() {
  const { attendantId = "" } = useParams();
  const [loading, setLoading] = useState(true);
  const [record, setRecord] = useState<any>(null);

  useEffect(() => {
    if (!supabase || !attendantId) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const { data } = await supabase.rpc("verify_saha_digital_id", {
          p_attendant_id: attendantId,
        });
        setRecord(data || { valid: false, reason: "Verification record unavailable." });
      } finally {
        setLoading(false);
      }
    })();
  }, [attendantId]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E8E2D9] p-8 space-y-5 shadow-sm text-center">
        <a href={SAHA_APP_CONFIG.websiteUrl} className="text-xs font-semibold text-[#1F4E46] hover:underline">
          LifeSakhi Credential Verification
        </a>

        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="size-7 animate-spin text-[#1F4E46]" />
          </div>
        ) : record?.valid ? (
          <div className="space-y-4">
            <div className="size-16 rounded-full bg-emerald-100 text-emerald-800 grid place-items-center mx-auto">
              <ShieldCheck className="size-9" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 text-xs font-bold">
                <BadgeCheck className="size-4" /> Verified Active LifeSakhi Saha
              </span>
              <h1 className="mt-3 font-display text-2xl font-semibold text-[#1F2B28]">
                {record.full_name}
              </h1>
              <p className="font-mono text-xs font-bold text-[#1F4E46] mt-1">{record.attendant_id}</p>
            </div>
            <div className="rounded-2xl bg-[#FAF7F2] border border-[#E8E2D9] p-4 text-xs text-left space-y-1.5">
              <p><strong>City Cluster:</strong> {record.city || "South India"}</p>
              <p><strong>Qualifications:</strong> {record.qualifications || "Verified Care Companion"}</p>
              {Array.isArray(record.verified_skills) && record.verified_skills.length > 0 && (
                <p><strong>Verified Skills:</strong> {record.verified_skills.join(", ")}</p>
              )}
            </div>
            <p className="text-[11px] text-[#5B6864]">
              For privacy protection, personal phone numbers, residential addresses, and identity documents are never displayed publicly.
            </p>
          </div>
        ) : (
          <div className="space-y-3 py-4">
            <div className="size-14 rounded-full bg-red-50 text-red-700 grid place-items-center mx-auto">
              <ShieldAlert className="size-7" />
            </div>
            <h1 className="font-display text-xl font-semibold text-[#1F2B28]">
              Verification Inactive or Not Found
            </h1>
            <p className="text-xs text-[#5B6864]">
              {record?.reason || `ID "${attendantId}" is currently pending verification or revoked.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
