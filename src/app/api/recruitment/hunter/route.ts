import { NextResponse } from "next/server";
import {
  listHunterCandidates,
  upsertLocalCandidates,
  runLocalHunt,
  updateHunterCandidate,
  addManualHunterCandidate,
  listJobPosts,
  createLocalJobPost,
  updateLocalJobPost,
  deleteLocalJobPost,
  runLocalJarvisChat,
  runLocalJarvisAnalyze,
  type HunterCandidate,
} from "@/lib/hunter-local-store";
import {
  getHunterOpenRouterKey,
  generateSearchStrategyWithAI,
  scoreCandidatesWithAI,
  chatWithJarvisAI,
  analyzeProfileWithJarvisAI,
} from "@/lib/hunter-ai";
import {
  isHunterSheetsConfigured,
  listSheetCandidates,
  appendSheetCandidates,
  updateSheetCandidate,
  listSheetJobPosts,
} from "@/lib/hunter-sheets";

async function runLiveSerpAndOpenRouterHunt(params: {
  jobDescription: string;
  targetProfiles: number;
  preferredCountry?: string;
  city?: string;
  requisitionId?: string;
}) {
  const serpKey = process.env.SERPAPI_API_KEY?.trim() || "";
  if (!serpKey) {
    throw new Error("SERPAPI_API_KEY is not configured.");
  }

  const strategy = await generateSearchStrategyWithAI(params);
  const allRaw: Array<{ Name: string; ProfileLink: string; Snippet: string }> = [];

  for (let page = 1; page <= strategy.maxPages; page++) {
    const start = Math.max(0, (page - 1) * 10);
    const url = new URL("https://serpapi.com/search");
    url.searchParams.set("api_key", serpKey);
    url.searchParams.set("engine", "google");
    url.searchParams.set("q", strategy.query);
    url.searchParams.set("start", String(start));

    const res = await fetch(url.toString());
    if (!res.ok) break;
    const json = await res.json();
    const organic = Array.isArray(json?.organic_results) ? json.organic_results : [];
    for (const item of organic) {
      allRaw.push({
        Name: String(item.title || "Candidate").replace(" - LinkedIn", "").trim(),
        ProfileLink: String(item.link || "").trim(),
        Snippet: String(item.snippet || "").trim(),
      });
    }
  }

  const scored = await scoreCandidatesWithAI(
    params.jobDescription,
    allRaw.map((c) => ({ Name: c.Name, Snippet: c.Snippet }))
  );

  const today = new Date().toISOString().slice(0, 10);
  const candidates: HunterCandidate[] = allRaw.map((raw, i) => {
    const ai = scored.find((s) => s.Name === raw.Name) || ({} as any);
    return {
      id: `LIVE-${Date.now()}-${i}`,
      name: raw.Name,
      profileLink: raw.ProfileLink,
      email: "",
      phone: "",
      snippet: raw.Snippet,
      status: "",
      notes: "",
      score: Math.min(10, Math.max(1, Number(ai.Score) || 5)),
      justification: String(ai.Justification || "Evaluated against JD."),
      category: String(ai.Category || "General"),
      dateAdded: today,
      source: "AI Hunt",
      requisitionId: params.requisitionId,
    };
  });

  return {
    query: strategy.query,
    maxPages: strategy.maxPages,
    totalFound: candidates.length,
    newAdded: candidates.length,
    candidates,
  };
}

export async function GET() {
  const hasAI = Boolean(getHunterOpenRouterKey());
  const hasSheets = isHunterSheetsConfigured();

  const [candidates, jobPosts] = await Promise.all([
    hasSheets ? listSheetCandidates().catch(() => listHunterCandidates()) : Promise.resolve(listHunterCandidates()),
    hasSheets ? listSheetJobPosts().catch(() => listJobPosts()) : Promise.resolve(listJobPosts()),
  ]);

  return NextResponse.json({
    success: true,
    mode: hasAI || hasSheets ? "live" : "local",
    capabilities: {
      ai: hasAI ? "openrouter" : "local",
      sheets: hasSheets ? "google-sheets" : "local",
      serp: Boolean(process.env.SERPAPI_API_KEY?.trim()),
      n8n: Boolean(process.env.N8N_HUNTER_WEBHOOK_URL?.trim()),
    },
    data: {
      candidates,
      jobPosts,
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body?.action || "").trim();
    const hasAI = Boolean(getHunterOpenRouterKey());
    const hasSheets = isHunterSheetsConfigured();

    if (action === "hunt") {
      const jobDescription = String(body.jobDescription || "").trim();
      if (!jobDescription) {
        return NextResponse.json(
          { success: false, message: "Job description is required." },
          { status: 400 }
        );
      }

      const targetProfiles = Number(body.targetProfiles) || 10;
      let result;

      if (hasAI && process.env.SERPAPI_API_KEY?.trim()) {
        result = await runLiveSerpAndOpenRouterHunt({
          jobDescription,
          targetProfiles,
          preferredCountry: body.preferredCountry,
          city: body.city,
          requisitionId: body.requisitionId,
        });
        if (hasSheets) {
          result.newAdded = await appendSheetCandidates(result.candidates);
        } else {
          result.newAdded = upsertLocalCandidates(result.candidates);
        }
      } else {
        result = runLocalHunt({
          jobDescription,
          targetProfiles,
          preferredCountry: body.preferredCountry,
          city: body.city,
          requisitionId: body.requisitionId,
        });
      }

      const candidates = hasSheets ? await listSheetCandidates() : listHunterCandidates();
      return NextResponse.json({
        success: true,
        data: result,
        candidates,
      });
    }

    if (action === "update-candidate") {
      if (!body.id) {
        return NextResponse.json({ success: false, message: "Candidate id is required." }, { status: 400 });
      }
      const id = String(body.id);
      if (hasSheets && id.startsWith("ROW-")) {
        await updateSheetCandidate(id, {
          status: body.status,
          notes: body.notes,
          email: body.email,
          phone: body.phone,
        });
        const candidates = await listSheetCandidates();
        return NextResponse.json({ success: true, candidates });
      }

      const updated = updateHunterCandidate(id, {
        status: body.status,
        notes: body.notes,
        email: body.email,
        phone: body.phone,
        fmsCandidateId: body.fmsCandidateId,
        resumeLink: body.resumeLink,
        resumeFileName: body.resumeFileName,
        resumeText: body.resumeText,
      });
      if (!updated) {
        return NextResponse.json({ success: false, message: "Candidate not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true, data: updated, candidates: listHunterCandidates() });
    }

    if (action === "add-manual") {
      const name = String(body.name || "").trim();
      if (!name) {
        return NextResponse.json({ success: false, message: "Candidate name is required." }, { status: 400 });
      }

      let created = addManualHunterCandidate({
        name,
        phone: body.phone,
        email: body.email,
        profileLink: body.profileLink,
        experience: body.experience,
        skills: body.skills,
        location: body.location,
        requisitionId: body.requisitionId,
        jdContext: body.jdContext,
        resumeLink: body.resumeLink,
        resumeFileName: body.resumeFileName,
        resumeText: body.resumeText,
      });

      if (hasAI) {
        try {
          const scored = await scoreCandidatesWithAI(
            String(body.jdContext || "Evaluate candidate fit for AHL role"),
            [{ Name: name, Snippet: created.snippet }]
          );
          if (scored[0]) {
            created = {
              ...created,
              score: Math.min(10, Math.max(1, Number(scored[0].Score) || created.score)),
              justification: scored[0].Justification || created.justification,
              category: scored[0].Category || created.category,
            };
            updateHunterCandidate(created.id, { notes: created.notes });
          }
        } catch {
          // keep local fallback score if OpenRouter fails
        }
      }

      return NextResponse.json({
        success: true,
        data: created,
        candidates: listHunterCandidates(),
      });
    }

    if (action === "create-job-post") {
      const jobTitle = String(body.jobTitle || "").trim();
      const jobDescription = String(body.jobDescription || "").trim();
      if (!jobTitle || !jobDescription) {
        return NextResponse.json(
          { success: false, message: "Job Title and Job Description are required." },
          { status: 400 }
        );
      }
      const res = createLocalJobPost({
        jobTitle,
        experience: body.experience,
        location: body.location,
        jobDescription,
        submittedBy: body.submittedBy || "HR Team",
      });
      return NextResponse.json({ success: true, data: res, jobPosts: listJobPosts() });
    }

    if (action === "update-job-post") {
      if (!body.jobId) {
        return NextResponse.json({ success: false, message: "jobId is required." }, { status: 400 });
      }
      const updated = updateLocalJobPost(String(body.jobId), {
        jobTitle: body.jobTitle,
        location: body.location,
        experience: body.experience,
        jobDescription: body.jobDescription,
      });
      if (!updated) {
        return NextResponse.json({ success: false, message: "Job post not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true, data: updated, jobPosts: listJobPosts() });
    }

    if (action === "delete-job-post") {
      if (!body.jobId) {
        return NextResponse.json({ success: false, message: "jobId is required." }, { status: 400 });
      }
      const deleted = deleteLocalJobPost(String(body.jobId));
      if (!deleted) {
        return NextResponse.json({ success: false, message: "Job post not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true, jobPosts: listJobPosts() });
    }

    if (action === "jarvis-chat") {
      const message = String(body.message || "").trim();
      if (!message) {
        return NextResponse.json({ success: false, message: "Message is required." }, { status: 400 });
      }
      if (hasAI) {
        const list = hasSheets ? await listSheetCandidates().catch(() => listHunterCandidates()) : listHunterCandidates();
        const summary = list
          .slice(0, 30)
          .map((c) => `${c.name} | Score: ${c.score}/10 | Source: ${c.source} | Status: ${c.status || "New"} | ${c.justification}`)
          .join("\n");
        const reply = await chatWithJarvisAI(message, summary);
        return NextResponse.json({ success: true, data: { reply } });
      }
      const reply = runLocalJarvisChat(message);
      return NextResponse.json({ success: true, data: { reply } });
    }

    if (action === "jarvis-analyze") {
      const profileText = String(body.profileText || "").trim();
      if (!profileText) {
        return NextResponse.json({ success: false, message: "Profile text is required." }, { status: 400 });
      }
      const reply = hasAI
        ? await analyzeProfileWithJarvisAI(profileText)
        : runLocalJarvisAnalyze(profileText);
      return NextResponse.json({ success: true, data: { reply } });
    }

    return NextResponse.json({ success: false, message: `Unknown action: ${action}` }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Hunter API error" },
      { status: 500 }
    );
  }
}
