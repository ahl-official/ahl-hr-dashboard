"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Loader2, MapPin, Briefcase, UploadCloud, FileText } from "lucide-react";

interface PublicJobInfo {
  jobId: string;
  jobTitle: string;
  location: string;
  experience: string;
  jobDescription: string;
}

export default function PublicApplyPage() {
  const params = useParams<{ jobId: string }>();
  const jobId = String(params?.jobId || "");

  const [job, setJob] = useState<PublicJobInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [parsingResume, setParsingResume] = useState(false);
  const [resumeFileName, setResumeFileName] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    linkedinUrl: "",
    location: "",
    company: "",
    currentTitle: "",
    experience: "",
    resumeLink: "",
    resumeText: "",
    resumeFileName: "",
  });

  useEffect(() => {
    if (!jobId) return;
    const clickKey = `ahl_local_click_${jobId}`;
    const alreadyClicked = typeof window !== "undefined" && localStorage.getItem(clickKey);

    fetch(`/api/recruitment/apply?jobId=${encodeURIComponent(jobId)}&trackClick=${alreadyClicked ? "0" : "1"}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) {
          setError(json.message || "Job post not found.");
        } else {
          setJob(json.data);
          if (!alreadyClicked && typeof window !== "undefined") {
            localStorage.setItem(clickKey, "1");
          }
        }
      })
      .catch(() => setError("Could not load job post."))
      .finally(() => setLoading(false));
  }, [jobId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/recruitment/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, ...form }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setSubmittedMsg(json.message || "Application submitted!");
    } catch (err: any) {
      setError(err?.message || "Failed to submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="bg-surface rounded-2xl border border-borderline p-6 shadow-card">
          <div className="text-[11px] font-bold uppercase tracking-widest text-primary mb-2">
            American Hairline · Careers (Local)
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-muted flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading role…
            </div>
          ) : error && !job ? (
            <div className="py-6 text-center text-xs text-rose-600 font-semibold">{error}</div>
          ) : job ? (
            <div className="space-y-3">
              <h1 className="text-xl font-bold text-navy">{job.jobTitle}</h1>
              <div className="flex flex-wrap gap-3 text-xs text-muted">
                {job.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {job.location}
                  </span>
                )}
                {job.experience && (
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5" /> {job.experience}
                  </span>
                )}
              </div>
              <div className="p-4 rounded-xl bg-canvas border border-borderline text-xs text-navy whitespace-pre-wrap leading-relaxed">
                {job.jobDescription}
              </div>
            </div>
          ) : null}
        </div>

        {submittedMsg ? (
          <div className="bg-surface rounded-2xl border border-emerald-200 p-8 text-center shadow-card space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h2 className="text-base font-bold text-navy">{submittedMsg}</h2>
            <p className="text-xs text-muted">
              This application is now visible in <strong>Recruitment → Candidate Hunter → Hunter ATS &amp; Job Posts</strong>.
            </p>
          </div>
        ) : (
          job && (
            <form
              onSubmit={handleSubmit}
              className="bg-surface rounded-2xl border border-borderline p-6 shadow-card space-y-4"
            >
              <h2 className="text-base font-bold text-navy">Apply for this role</h2>
              {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs">{error}</div>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Email *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Phone *</label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">LinkedIn URL</label>
                  <input
                    type="url"
                    value={form.linkedinUrl}
                    onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                    placeholder="https://www.linkedin.com/in/..."
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Current Location</label>
                  <input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Current Company</label>
                  <input
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Current Role</label>
                  <input
                    value={form.currentTitle}
                    onChange={(e) => setForm({ ...form, currentTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Experience</label>
                  <input
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    placeholder="e.g. 3 years"
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-[11px] font-semibold text-muted uppercase">
                    Upload Resume (PDF)
                  </label>
                  <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-dashed border-borderline bg-canvas hover:border-primary cursor-pointer transition-colors">
                    <div className="flex items-center gap-2 text-xs text-navy">
                      {parsingResume ? (
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      ) : resumeFileName ? (
                        <FileText className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <UploadCloud className="w-4 h-4 text-primary" />
                      )}
                      <span>
                        {parsingResume
                          ? "Reading PDF resume..."
                          : resumeFileName
                          ? `Uploaded: ${resumeFileName}`
                          : "Choose PDF file to upload resume directly"}
                      </span>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-white border border-borderline text-[11px] font-semibold text-primary">
                      Browse PDF
                    </span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      className="hidden"
                      disabled={parsingResume}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setParsingResume(true);
                        setError("");
                        try {
                          const fd = new FormData();
                          fd.append("file", file);
                          const res = await fetch("/api/recruitment/parse-resume", { method: "POST", body: fd });
                          const json = await res.json();
                          if (!json.success) {
                            setError(json.message || "Could not read PDF resume.");
                          } else {
                            setResumeFileName(json.data.fileName);
                            setForm((prev) => ({
                              ...prev,
                              resumeLink: json.data.fileUrl || "",
                              resumeText: json.data.text,
                              resumeFileName: json.data.fileName,
                            }));
                          }
                        } catch {
                          setError("Failed to upload PDF resume.");
                        } finally {
                          setParsingResume(false);
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit Application
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
}
