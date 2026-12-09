"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Crosshair,
  Briefcase,
  Bot,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
  Plus,
  Edit3,
  Trash2,
  Send,
  X,
  UserPlus,
  RotateCcw,
  Search,
} from "lucide-react";
import type { FmsRequisition } from "@/types/fms";
import type { HunterCandidate, LocalJobPost } from "@/lib/hunter-local-store";
import { pickIcpForPosition } from "@/lib/cv-screening";
import type { PositionKitRecord } from "@/lib/position-kit";

export type HunterSubTab = "hunt" | "posts" | "jarvis";

interface CandidateHunterTabProps {
  initialRequisition?: FmsRequisition | null;
  initialSubTab?: HunterSubTab;
  onShortlistedToApplications?: () => void;
  onShortlistedToPipeline?: (requisitionId?: string) => void;
  onDataChanged?: () => void;
}

function sourceBadgeTone(source: HunterCandidate["source"]): string {
  if (source === "Job Post") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (source === "Manual") return "bg-purple-50 text-purple-700 border-purple-200";
  return "bg-blue-50 text-blue-700 border-blue-200";
}

function buildLinkedInPostCopy(post: LocalJobPost, origin: string): string {
  const applyUrl = `${origin}${post.applicationFormLink}`;
  const details = [
    post.location ? `📍 Location: ${post.location}` : "",
    post.experience ? `💼 Experience: ${post.experience}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const roleTag =
    "#" +
    post.jobTitle
      .replace(/[^A-Za-z0-9 ]+/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join("");

  return [
    `🚀 We're Hiring: ${post.jobTitle}`,
    details,
    "",
    "About the Role:",
    post.jobDescription,
    "",
    `📩 Apply here: ${applyUrl}`,
    "",
    `#Hiring #Jobs #Careers #AmericanHairline ${roleTag}`,
  ]
    .filter((line, i, arr) => line !== "" || (i > 0 && arr[i - 1] !== ""))
    .join("\n");
}

function scoreBadgeTone(score: number): string {
  if (score >= 8) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (score >= 6) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-slate-100 text-slate-600 border-slate-200";
}

export default function CandidateHunterTab({
  initialRequisition,
  initialSubTab = "hunt",
  onShortlistedToApplications,
  onShortlistedToPipeline,
  onDataChanged,
}: CandidateHunterTabProps) {
  const [subTab, setSubTab] = useState<HunterSubTab>(initialSubTab);
  const [candidates, setCandidates] = useState<HunterCandidate[]>([]);
  const [jobPosts, setJobPosts] = useState<LocalJobPost[]>([]);
  const [requisitions, setRequisitions] = useState<FmsRequisition[]>([]);
  const [positionKits, setPositionKits] = useState<PositionKitRecord[]>([]);
  const [matchedKitName, setMatchedKitName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [capabilities, setCapabilities] = useState<{ ai?: string; sheets?: string; serp?: boolean }>({});
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  // Hunt Form State
  const [selectedReqId, setSelectedReqId] = useState<string>(initialRequisition?.id || "");
  const [jd, setJd] = useState<string>("");
  const [city, setCity] = useState<string>(initialRequisition?.location || "");
  const [country, setCountry] = useState<string>("India");
  const [targetProfiles, setTargetProfiles] = useState<number>(10);
  const [hunting, setHunting] = useState(false);
  const [lastQuery, setLastQuery] = useState<string>("");
  const [latestResults, setLatestResults] = useState<HunterCandidate[]>([]);
  const [minScoreFilter, setMinScoreFilter] = useState<number>(0);

  // ATS Filters
  const [atsSearch, setAtsSearch] = useState("");
  const [atsSourceFilter, setAtsSourceFilter] = useState("All");
  const [atsMinScore, setAtsMinScore] = useState<number>(0);
  const [atsStatus, setAtsStatus] = useState("All");
  const [atsCategory, setAtsCategory] = useState("All");
  const [atsDateFilter, setAtsDateFilter] = useState("All");
  const [shortlistingId, setShortlistingId] = useState<string | null>(null);

  // Manual Add Modal
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);
  const [manualForm, setManualForm] = useState({
    name: "",
    phone: "",
    email: "",
    profileLink: "",
    experience: "",
    skills: "",
    location: "Mumbai",
  });

  // Phone Guard Modal for LinkedIn-only candidates moving to Pipeline FMS
  const [phonePromptCand, setPhonePromptCand] = useState<HunterCandidate | null>(null);
  const [phonePromptValue, setPhonePromptValue] = useState("");
  const [emailPromptValue, setEmailPromptValue] = useState("");

  // Job Post Filters & Form State
  const [jpSearch, setJpSearch] = useState("");
  const [jpStatusFilter, setJpStatusFilter] = useState("All");
  const [jpDateFilter, setJpDateFilter] = useState("All");
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jpTitle, setJpTitle] = useState("");
  const [jpExperience, setJpExperience] = useState("");
  const [jpLocation, setJpLocation] = useState("");
  const [jpDesc, setJpDesc] = useState("");
  const [savingPost, setSavingPost] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Jarvis State
  const [jarvisMessages, setJarvisMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([
    {
      role: "assistant",
      text: "J.A.R.V.I.S. is running in Local Mode. Ask me to rank top candidates, draft WhatsApp outreach, generate screening questions, or paste a resume above for a deep-dive check.",
    },
  ]);
  const [jarvisInput, setJarvisInput] = useState("");
  const [resumeDrop, setResumeDrop] = useState("");
  const [jarvisLoading, setJarvisLoading] = useState(false);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 3500);
  };

  const applyRequisitionAndKit = (req: FmsRequisition, kitsList: PositionKitRecord[]) => {
    const icpMatch = pickIcpForPosition(kitsList, req.jobTitle);
    const fullKit = icpMatch ? kitsList.find((k) => k.icpId === icpMatch.icpId) : undefined;
    const kit = fullKit?.kit;

    const reqExp =
      req.minExp || req.maxExp
        ? [req.minExp, req.maxExp].filter(Boolean).join(" - ") + " years"
        : "";
    const expText = kit?.requiredExperience || reqExp;
    const locText = req.workLocation || req.location || "Mumbai";

    const parts: string[] = [
      `${req.jobTitle} — ${req.department || "General"} (${locText}${req.employmentType ? ` · ${req.employmentType}` : ""})`,
    ];
    if (req.jobDescription) parts.push(`\n${req.jobDescription.trim()}`);
    if (expText) parts.push(`Experience: ${expText}`);
    if (req.requiredSkills) parts.push(`Required Skills: ${req.requiredSkills}`);
    if (kit?.mustHaveSkills) parts.push(`Must-Have Skills: ${kit.mustHaveSkills.replace(/\n+/g, ", ")}`);
    if (kit?.keyResponsibilities) parts.push(`Responsibilities: ${kit.keyResponsibilities.replace(/\n+/g, "; ")}`);
    if (kit?.preferredIndustry) parts.push(`Preferred Industry: ${kit.preferredIndustry}`);
    if (kit?.redFlags) parts.push(`Red Flags to Avoid: ${kit.redFlags.replace(/\n+/g, ", ")}`);
    if (req.notes) parts.push(`Notes: ${req.notes}`);

    const builtJd = parts.join("\n");
    setJd(builtJd);
    setCity(req.location || req.workLocation || "Mumbai");
    setMatchedKitName(fullKit ? `${fullKit.roleName} (${fullKit.approval})` : null);

    // Also pre-fill Create Job Post form (unless HR is editing an existing post)
    if (!editingJobId) {
      setJpTitle(req.jobTitle);
      setJpExperience(expText);
      setJpLocation(locText.toLowerCase().includes("india") ? locText : `${locText}, India`);
      setJpDesc(builtJd);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [hunterRes, reqRes, icpRes] = await Promise.all([
        fetch("/api/recruitment/hunter", { cache: "no-store" }),
        fetch("/api/recruitment/requisitions", { cache: "no-store" }),
        fetch("/api/recruitment/icp", { cache: "no-store" }).catch(() => null),
      ]);
      const hunterJson = await hunterRes.json();
      const reqJson = await reqRes.json();
      const icpJson = icpRes ? await icpRes.json().catch(() => null) : null;

      const kitsList: PositionKitRecord[] = icpJson?.success ? icpJson.data || [] : [];
      setPositionKits(kitsList);

      if (hunterJson.success) {
        setCandidates(hunterJson.data.candidates || []);
        setJobPosts(hunterJson.data.jobPosts || []);
        if (hunterJson.capabilities) setCapabilities(hunterJson.capabilities);
      }
      if (reqJson.success) {
        const reqs: FmsRequisition[] = reqJson.data?.requisitions || [];
        setRequisitions(reqs);
        if (initialRequisition) {
          setSelectedReqId(initialRequisition.id);
          applyRequisitionAndKit(initialRequisition, kitsList);
        }
      }
    } catch {
      showToast(false, "Failed to load local Hunter data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    onDataChanged?.();
  }, [candidates, jobPosts]);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialRequisition) {
      setSelectedReqId(initialRequisition.id);
      applyRequisitionAndKit(initialRequisition, positionKits);
      setSubTab("hunt");
    }
  }, [initialRequisition]);

  const handleSelectReq = (reqId: string) => {
    setSelectedReqId(reqId);
    const found = requisitions.find((r) => r.id === reqId);
    if (found) {
      applyRequisitionAndKit(found, positionKits);
    } else {
      setMatchedKitName(null);
      setJd("");
      setCity("");
      if (!editingJobId) {
        setJpTitle("");
        setJpExperience("");
        setJpLocation("");
        setJpDesc("");
      }
    }
  };

  const handleRunHunt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jd.trim()) return;
    setHunting(true);
    const finalTarget = targetProfiles && targetProfiles > 0 ? targetProfiles : 10;
    try {
      const res = await fetch("/api/recruitment/hunter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "hunt",
          jobDescription: jd,
          targetProfiles: finalTarget,
          preferredCountry: country,
          city,
          requisitionId: selectedReqId || undefined,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setLastQuery(json.data.query);
      setLatestResults(json.data.candidates || []);
      setCandidates(json.candidates || []);
      showToast(true, `Local AI Hunt complete: ${json.data.totalFound} profiles scored (${json.data.newAdded} new).`);
    } catch (err: any) {
      showToast(false, err?.message || "Hunt failed.");
    } finally {
      setHunting(false);
    }
  };

  const handleUpdateCandidate = async (id: string, updates: Partial<HunterCandidate>) => {
    setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    setLatestResults((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    await fetch("/api/recruitment/hunter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update-candidate", id, ...updates }),
    });
  };

  const handleShortlistToApplications = async (cand: HunterCandidate) => {
    setShortlistingId(cand.id);
    try {
      await handleUpdateCandidate(cand.id, {
        status: "Shortlisted",
      });
      showToast(true, `${cand.name} moved to Candidate Applications!`);
    } catch (err: any) {
      showToast(false, err?.message || "Could not shortlist candidate.");
    } finally {
      setShortlistingId(null);
    }
  };

  const handleAddManualCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.name.trim()) return;
    setManualSaving(true);
    try {
      const res = await fetch("/api/recruitment/hunter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add-manual",
          ...manualForm,
          requisitionId: selectedReqId || undefined,
          jdContext: jd,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setCandidates(json.candidates || []);
      setIsManualOpen(false);
      setManualForm({ name: "", phone: "", email: "", profileLink: "", experience: "", skills: "", location: "Mumbai" });
      showToast(true, `${json.data.name} added & AI-scored (${json.data.score}/10)!`);
    } catch (err: any) {
      showToast(false, err?.message || "Failed to add candidate.");
    } finally {
      setManualSaving(false);
    }
  };

  const handleCopyInviteAndOpenLinkedIn = (cand: HunterCandidate) => {
    const firstName = cand.name.split(" ")[0] || cand.name;
    const latestPost = jobPosts[0];
    const applyLink = latestPost ? `${origin}${latestPost.applicationFormLink}` : `${origin}/recruitment`;
    const roleName = latestPost?.jobTitle || cand.category || "our open role";
    const msg = `Hi ${firstName}, I'm with the HR team at American Hairline. Your background in ${cand.category} stood out for ${roleName}. If you're open to exploring, please share your contact details & resume in 30 seconds here: ${applyLink}`;

    navigator.clipboard?.writeText(msg);
    showToast(true, `Copied LinkedIn invite for ${firstName}! Paste & send in LinkedIn.`);
    if (cand.profileLink) {
      window.open(cand.profileLink, "_blank", "noopener,noreferrer");
    }
    if (!cand.status) {
      handleUpdateCandidate(cand.id, { status: "To Contact" });
    }
  };

  const handleSaveJobPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jpTitle.trim() || !jpDesc.trim()) return;
    setSavingPost(true);
    try {
      const res = await fetch("/api/recruitment/hunter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingJobId
            ? {
                action: "update-job-post",
                jobId: editingJobId,
                jobTitle: jpTitle,
                experience: jpExperience,
                location: jpLocation,
                jobDescription: jpDesc,
              }
            : {
                action: "create-job-post",
                jobTitle: jpTitle,
                experience: jpExperience,
                location: jpLocation,
                jobDescription: jpDesc,
              }
        ),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setJobPosts(json.jobPosts || []);
      showToast(
        true,
        editingJobId ? "Job Post updated!" : json.data?.message || "Job Post created!"
      );
      setEditingJobId(null);
      setJpTitle("");
      setJpExperience("");
      setJpDesc("");
    } catch (err: any) {
      showToast(false, err?.message || "Failed to save Job Post.");
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeleteJobPost = async (jobId: string) => {
    const res = await fetch("/api/recruitment/hunter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete-job-post", jobId }),
    });
    const json = await res.json();
    if (json.success) {
      setJobPosts(json.jobPosts || []);
      showToast(true, "Job Post deleted.");
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const sendJarvis = async (customText?: string) => {
    const msg = (customText ?? jarvisInput).trim();
    if (!msg) return;
    setJarvisMessages((prev) => [...prev, { role: "user", text: msg }]);
    if (!customText) setJarvisInput("");
    setJarvisLoading(true);
    try {
      const res = await fetch("/api/recruitment/hunter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "jarvis-chat", message: msg }),
      });
      const json = await res.json();
      setJarvisMessages((prev) => [
        ...prev,
        { role: "assistant", text: json.data?.reply || "Unable to respond." },
      ]);
    } finally {
      setJarvisLoading(false);
    }
  };

  const analyzeProfile = async () => {
    if (!resumeDrop.trim()) return;
    setJarvisMessages((prev) => [
      ...prev,
      { role: "user", text: `Analyze pasted profile (${resumeDrop.trim().slice(0, 60)}…)` },
    ]);
    setJarvisLoading(true);
    try {
      const res = await fetch("/api/recruitment/hunter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "jarvis-analyze", profileText: resumeDrop }),
      });
      const json = await res.json();
      setResumeDrop("");
      setJarvisMessages((prev) => [
        ...prev,
        { role: "assistant", text: json.data?.reply || "Analysis complete." },
      ]);
    } finally {
      setJarvisLoading(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    candidates.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return ["All", ...Array.from(set).sort()];
  }, [candidates]);

  const filteredAts = useMemo(() => {
    const q = atsSearch.toLowerCase().trim();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return candidates.filter((c) => {
      if (c.status === "Dismissed") return false;
      if (atsSourceFilter !== "All" && c.source !== atsSourceFilter) return false;
      if (c.score < atsMinScore) return false;
      if (atsCategory !== "All" && c.category !== atsCategory) return false;
      if (atsStatus !== "All") {
        if (atsStatus === "New" && c.status !== "") return false;
        if (atsStatus !== "New" && c.status !== atsStatus) return false;
      }
      if (atsDateFilter !== "All") {
        const d = new Date(c.dateAdded);
        if (Number.isNaN(d.getTime())) return false;
        const diffDays = Math.floor((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
        if (atsDateFilter === "Today" && diffDays > 1) return false;
        if (atsDateFilter === "7Days" && diffDays > 7) return false;
        if (atsDateFilter === "30Days" && diffDays > 30) return false;
      }
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.justification.toLowerCase().includes(q) ||
          c.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [candidates, atsSearch, atsSourceFilter, atsMinScore, atsCategory, atsStatus, atsDateFilter]);

  const filteredJobPosts = useMemo(() => {
    const q = jpSearch.toLowerCase().trim();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return jobPosts.filter((post) => {
      if (jpStatusFilter !== "All" && post.status !== jpStatusFilter) return false;
      if (jpDateFilter !== "All") {
        const d = new Date(post.createdAt);
        if (Number.isNaN(d.getTime())) return false;
        const diffDays = Math.floor((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
        if (jpDateFilter === "Today" && diffDays > 1) return false;
        if (jpDateFilter === "7Days" && diffDays > 7) return false;
        if (jpDateFilter === "30Days" && diffDays > 30) return false;
      }
      if (q) {
        return (
          post.jobTitle.toLowerCase().includes(q) ||
          post.location.toLowerCase().includes(q) ||
          post.jobDescription.toLowerCase().includes(q) ||
          post.applicants.some((a) => a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [jobPosts, jpSearch, jpStatusFilter, jpDateFilter]);

  const visibleHuntCards = useMemo(() => {
    const sourceList = latestResults.length > 0 ? latestResults : candidates;
    return sourceList.filter((c) => c.status !== "Dismissed" && c.score >= minScoreFilter);
  }, [latestResults, candidates, minScoreFilter]);

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="space-y-4">
      {/* Local Mode Banner + Sub-Navigation */}
      <div className="bg-surface rounded-xl border border-borderline p-3 shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSubTab("hunt")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              subTab === "hunt" ? "bg-primary text-white" : "text-muted hover:text-navy hover:bg-canvas"
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>AI Hunt</span>
          </button>
          <button
            onClick={() => setSubTab("posts")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              subTab === "posts" ? "bg-primary text-white" : "text-muted hover:text-navy hover:bg-canvas"
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Job Posts</span>
            <span className={`text-[10px] px-1.5 rounded-full ${subTab === "posts" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>
              {jobPosts.length}
            </span>
          </button>
          <button
            onClick={() => setSubTab("jarvis")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              subTab === "jarvis" ? "bg-primary text-white" : "text-muted hover:text-navy hover:bg-canvas"
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>J.A.R.V.I.S. Copilot</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              capabilities.ai === "openrouter" || capabilities.sheets === "google-sheets"
                ? "bg-blue-50 text-blue-700 border-blue-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                capabilities.ai === "openrouter" || capabilities.sheets === "google-sheets"
                  ? "bg-blue-500"
                  : "bg-emerald-500"
              }`}
            />
            {capabilities.ai === "openrouter" || capabilities.sheets === "google-sheets"
              ? `Live Mode (${[
                  capabilities.ai === "openrouter" ? "Test OpenRouter AI" : "Local AI",
                  capabilities.sheets === "google-sheets" ? "Google Sheets" : "Local Store",
                  capabilities.serp ? "SerpAPI" : null,
                ]
                  .filter(Boolean)
                  .join(" · ")})`
              : "Local Sandbox Mode (Add keys to .env.local to go live)"}
          </span>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            toast.ok
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span>{toast.text}</span>
          <button onClick={() => setToast(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────── */}
      {/* SUB-TAB 1: AI HUNT                                               */}
      {/* ──────────────────────────────────────────────────────────────── */}
      {subTab === "hunt" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Hunt Form */}
          <form
            onSubmit={handleRunHunt}
            className="lg:col-span-5 bg-surface rounded-xl border border-borderline p-5 shadow-card space-y-4 h-fit"
          >
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <div>
                <h3 className="text-sm font-bold text-navy flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-primary" />
                  Launch Local AI Hunt
                </h3>
                <p className="text-[11px] text-muted">Pre-fill from an open requisition or paste any JD.</p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted uppercase mb-1">
                Link to Open Requisition
              </label>
              <select
                value={selectedReqId}
                onChange={(e) => handleSelectReq(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
              >
                <option value="">-- Optional: Select Requisition --</option>
                {requisitions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.id} · {r.jobTitle} ({r.location || "Any"})
                  </option>
                ))}
              </select>
              {selectedReqId && (
                <div className="mt-1.5 text-[11px]">
                  {matchedKitName ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                      ✓ Auto-filled from Position Kit: {matchedKitName}
                    </span>
                  ) : (
                    <span className="text-muted">
                      Synced with Requisition details (no Position Kit matched for this role yet)
                    </span>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted uppercase mb-1">
                Job Description *
              </label>
              <textarea
                required
                rows={4}
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy leading-relaxed"
                placeholder="Describe role, skills, clinic experience..."
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted uppercase mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Mumbai"
                  className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g. India"
                  className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-semibold text-muted uppercase">
                  Target Profiles
                </label>
                {targetProfiles > 0 && (
                  <span className="text-[11px] font-medium text-primary">
                    {targetProfiles} {targetProfiles === 1 ? "Profile" : "Profiles"}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 mb-2">
                {[10, 20, 30].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setTargetProfiles(n)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      targetProfiles === n
                        ? "bg-primary/10 border-primary text-primary shadow-xs"
                        : "bg-canvas border-borderline text-muted hover:text-navy hover:border-navy/30"
                    }`}
                  >
                    {n} Profiles
                  </button>
                ))}
              </div>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={targetProfiles || ""}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setTargetProfiles(isNaN(val) ? 0 : Math.max(1, val));
                  }}
                  placeholder="Or enter custom number (e.g. 15, 25, 50)"
                  className="w-full px-3 py-1.5 pr-14 rounded-lg border border-borderline bg-white text-xs text-navy placeholder:text-muted/60 focus:border-primary focus:outline-none"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-muted pointer-events-none">
                  profiles
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={hunting}
              className="w-full py-2.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {hunting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4" />}
              <span>{hunting ? "Scoring Local Talent Pool…" : "Start Local AI Hunt"}</span>
            </button>

            {lastQuery && (
              <div className="p-2.5 rounded-lg bg-canvas border border-borderline text-[11px] text-muted">
                <span className="font-semibold text-navy">Generated LinkedIn Query:</span>{" "}
                <code className="text-primary">{lastQuery}</code>
              </div>
            )}
          </form>

          {/* Right: Scored Candidate Cards */}
          <div className="lg:col-span-7 bg-surface rounded-xl border border-borderline p-5 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-borderline">
              <div>
                <h3 className="text-sm font-bold text-navy">
                  {latestResults.length > 0 ? "Latest Hunt Results" : "Top Sourced Candidates"}
                </h3>
                <p className="text-[11px] text-muted">
                  Review AI match scores and click <strong>Shortlist</strong> to move them to Candidate Applications.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setMinScoreFilter(0)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    minScoreFilter === 0 ? "bg-primary text-white" : "bg-canvas text-muted"
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setMinScoreFilter(7)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    minScoreFilter === 7 ? "bg-primary text-white" : "bg-canvas text-muted"
                  }`}
                >
                  Strong Fit (7+)
                </button>
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center text-xs text-muted">Loading sourced profiles…</div>
            ) : visibleHuntCards.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted">
                No candidates match this filter. Try lowering the score filter or running a new hunt.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleHuntCards.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-borderline bg-canvas/40 p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-navy">{c.name}</h4>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-700">
                            {c.category}
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md text-xs font-bold border ${scoreBadgeTone(c.score)}`}>
                          {c.score}/10
                        </span>
                      </div>
                      <p className="text-[11px] text-navy leading-relaxed">{c.justification}</p>
                      <p className="text-[11px] text-muted line-clamp-2">{c.snippet}</p>
                    </div>

                    <div className="pt-2 border-t border-borderline flex items-center justify-between gap-2">
                      {c.profileLink ? (
                        <a
                          href={c.profileLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-1"
                        >
                          LinkedIn <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-muted">Direct Applicant</span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {c.status === "Shortlisted to FMS" ? (
                          <button
                            type="button"
                            onClick={() => onShortlistedToPipeline?.(c.requisitionId || selectedReqId)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> In Pipeline →
                          </button>
                        ) : c.status === "Shortlisted" ? (
                          <button
                            type="button"
                            onClick={() => onShortlistedToApplications?.()}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> In Applications →
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateCandidate(c.id, { status: "Dismissed" })}
                              className="px-2 py-1 rounded-lg border border-borderline text-[11px] text-muted hover:text-navy cursor-pointer"
                            >
                              Dismiss
                            </button>
                            <button
                              type="button"
                              disabled={shortlistingId === c.id}
                              onClick={() => handleShortlistToApplications(c)}
                              className="px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-semibold hover:bg-primary/95 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              {shortlistingId === c.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <UserPlus className="w-3 h-3" />
                              )}
                              Shortlist
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────── */}
      {/* SUB-TAB 2: JOB POSTS                                             */}
      {/* ──────────────────────────────────────────────────────────────── */}
      {subTab === "posts" && (
        <div className="space-y-5">
          {/* Create / Edit Form */}
          <form
            onSubmit={handleSaveJobPost}
            className="bg-surface rounded-xl border border-borderline p-5 shadow-card space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-borderline">
              <div>
                <h3 className="text-sm font-bold text-navy">
                  {editingJobId ? "Edit Job Post" : "Create Local Job Post"}
                </h3>
                <p className="text-[11px] text-muted">
                  Generates a LinkedIn-ready post and a working local application form (`/apply/[jobId]`).
                </p>
              </div>
              {editingJobId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingJobId(null);
                    setJpTitle("");
                    setJpExperience("");
                    setJpDesc("");
                  }}
                  className="text-xs text-muted hover:text-navy cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold text-muted uppercase mb-1">
                  Link to Open Requisition
                </label>
                <select
                  value={selectedReqId}
                  onChange={(e) => handleSelectReq(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                >
                  <option value="">-- Optional: Select Open Requisition to Auto-Fill --</option>
                  {requisitions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} · {r.jobTitle} ({r.location || "Any"})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Job Description *</label>
                <textarea
                  required
                  rows={5}
                  value={jpDesc}
                  onChange={(e) => setJpDesc(e.target.value)}
                  placeholder="Paste the complete Job Description..."
                  className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Job Title *</label>
                  <input
                    required
                    type="text"
                    value={jpTitle}
                    onChange={(e) => setJpTitle(e.target.value)}
                    placeholder="e.g. Clinic Consultant"
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Experience</label>
                  <input
                    type="text"
                    value={jpExperience}
                    onChange={(e) => setJpExperience(e.target.value)}
                    placeholder="e.g. 2-4 years"
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted uppercase mb-1">Location</label>
                  <input
                    type="text"
                    value={jpLocation}
                    onChange={(e) => setJpLocation(e.target.value)}
                    placeholder="e.g. Mumbai, India"
                    className="w-full px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPost}
                  className="w-full py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/95 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingJobId ? "Update Job Post" : "Create Job Post"}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Job Post Filter Bar */}
          <div className="bg-surface rounded-xl border border-borderline p-3.5 shadow-card flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-navy">
              All Job Posts ({filteredJobPosts.length})
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={jpSearch}
                  onChange={(e) => setJpSearch(e.target.value)}
                  placeholder="Search posts or applicants..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-borderline bg-white text-xs text-navy"
                />
              </div>
              <select
                value={jpStatusFilter}
                onChange={(e) => setJpStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-borderline bg-white text-xs text-navy"
              >
                <option value="All">All Statuses</option>
                <option value="Not Posted">Not Posted</option>
                <option value="Posted">Posted</option>
                <option value="Receiving Applications">Receiving Applications</option>
              </select>
              <select
                value={jpDateFilter}
                onChange={(e) => setJpDateFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-borderline bg-white text-xs text-navy"
              >
                <option value="All">All Time</option>
                <option value="Today">Added Today</option>
                <option value="7Days">Past 7 Days</option>
                <option value="30Days">Past 30 Days</option>
              </select>
            </div>
          </div>

          {/* Job Post Cards */}
          <div className="space-y-4">
            {filteredJobPosts.map((post) => {
              const linkedInCopy = buildLinkedInPostCopy(post, origin);
              const fullApplyUrl = `${origin}${post.applicationFormLink}`;
              return (
                <div key={post.jobId} className="bg-surface rounded-xl border border-borderline p-5 shadow-card space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-navy">{post.jobTitle}</h4>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                          {post.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted mt-0.5">
                        {post.location} {post.experience ? `· ${post.experience}` : ""} · {post.applicationLinkClicks} clicks · {post.applicationsCount} applicant(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingJobId(post.jobId);
                          setJpTitle(post.jobTitle);
                          setJpExperience(post.experience);
                          setJpLocation(post.location);
                          setJpDesc(post.jobDescription);
                        }}
                        className="p-1.5 rounded-lg border border-borderline text-muted hover:text-navy cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteJobPost(post.jobId)}
                        className="p-1.5 rounded-lg border border-borderline text-rose-500 hover:bg-rose-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-canvas border border-borderline space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-navy uppercase">Public Apply Form Link</span>
                        <div className="flex items-center gap-2">
                          <a
                            href={post.applicationFormLink}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-semibold text-primary hover:underline inline-flex items-center gap-1"
                          >
                            Test Form <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => copyText(`link-${post.jobId}`, fullApplyUrl)}
                            className="text-[11px] font-semibold text-navy inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedKey === `link-${post.jobId}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                            Copy
                          </button>
                        </div>
                      </div>
                      <input
                        readOnly
                        value={fullApplyUrl}
                        className="w-full px-2.5 py-1.5 rounded border border-borderline bg-white text-[11px] text-muted"
                      />
                    </div>

                    <div className="p-3 rounded-lg bg-canvas border border-borderline space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-navy uppercase">LinkedIn Post Copy</span>
                        <button
                          type="button"
                          onClick={() => copyText(`li-${post.jobId}`, linkedInCopy)}
                          className="text-[11px] font-semibold text-primary inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === `li-${post.jobId}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          Copy Post
                        </button>
                      </div>
                      <pre className="text-[11px] text-muted whitespace-pre-wrap max-h-24 overflow-y-auto font-sans">
                        {linkedInCopy}
                      </pre>
                    </div>
                  </div>

                  {post.applicants.length > 0 && (
                    <div className="pt-2 border-t border-borderline">
                      <div className="text-[11px] font-bold text-navy mb-2">
                        Applicants ({post.applicants.length})
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {post.applicants.map((a) => (
                          <div key={a.applicationId} className="p-3 rounded-lg bg-canvas border border-borderline text-[11px] space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-navy">{a.name}</span>
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                                {a.status || "New"}
                              </span>
                            </div>
                            <div className="text-navy">
                              {a.currentTitle || "Applicant"} {a.company ? `at ${a.company}` : ""} {a.experience ? `· ${a.experience}` : ""}
                            </div>
                            <div className="text-muted">
                              {a.email} · {a.phone} {a.location ? `· ${a.location}` : ""}
                            </div>
                            <div className="flex flex-wrap gap-3 pt-0.5">
                              {a.linkedinUrl && (
                                <a href={a.linkedinUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                                  LinkedIn <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                              {a.resumeLink && (
                                <a href={a.resumeLink} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline inline-flex items-center gap-1">
                                  Resume <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────── */}
      {/* SUB-TAB 4: J.A.R.V.I.S. COPILOT                                  */}
      {/* ──────────────────────────────────────────────────────────────── */}
      {subTab === "jarvis" && (
        <div className="bg-surface rounded-xl border border-borderline p-5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-borderline">
            <div>
              <h3 className="text-sm font-bold text-navy flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-primary" />
                J.A.R.V.I.S. HR Copilot (Local)
              </h3>
              <p className="text-[11px] text-muted">
                Analyzes your local Hunter ATS &amp; Job Posts without calling external AI APIs.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                "Who are the top candidates to shortlist?",
                "Draft a WhatsApp outreach message",
                "Give me screening interview questions",
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendJarvis(prompt)}
                  className="px-2.5 py-1 rounded-full bg-canvas border border-borderline text-[11px] font-medium text-navy hover:border-primary cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  setJarvisMessages([
                    {
                      role: "assistant",
                      text: "Memory cleared. J.A.R.V.I.S. (Local Mode) is ready for your next instruction.",
                    },
                  ])
                }
                className="px-2.5 py-1 rounded-full bg-canvas border border-borderline text-[11px] font-semibold text-muted hover:text-navy inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reboot
              </button>
            </div>
          </div>

          {/* Deep-dive resume paste */}
          <div className="p-3 rounded-xl bg-canvas border border-borderline flex flex-col sm:flex-row gap-2">
            <textarea
              rows={2}
              value={resumeDrop}
              onChange={(e) => setResumeDrop(e.target.value)}
              placeholder="Paste a candidate's LinkedIn profile or resume text for instant local analysis..."
              className="flex-1 px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
            />
            <button
              type="button"
              onClick={analyzeProfile}
              disabled={jarvisLoading || !resumeDrop.trim()}
              className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary/95 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              Analyze Profile
            </button>
          </div>

          {/* Chat Feed */}
          <div className="h-72 overflow-y-auto space-y-3 p-3 rounded-xl bg-canvas/50 border border-borderline">
            {jarvisMessages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs whitespace-pre-wrap leading-relaxed ${
                    m.role === "user"
                      ? "bg-primary text-white"
                      : "bg-white border border-borderline text-navy"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {jarvisLoading && (
              <div className="text-xs text-muted italic">J.A.R.V.I.S. is thinking…</div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendJarvis();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={jarvisInput}
              onChange={(e) => setJarvisInput(e.target.value)}
              placeholder="Ask J.A.R.V.I.S. about candidates, outreach, or interview prep..."
              className="flex-1 px-3 py-2 rounded-lg border border-borderline bg-white text-xs text-navy"
            />
            <button
              type="submit"
              disabled={jarvisLoading || !jarvisInput.trim()}
              className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
