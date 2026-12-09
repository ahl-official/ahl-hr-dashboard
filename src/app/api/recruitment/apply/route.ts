import { NextResponse } from "next/server";
import {
  getJobPostById,
  recordJobClick,
  submitLocalJobApplication,
  updateHunterCandidate,
} from "@/lib/hunter-local-store";
import { getHunterOpenRouterKey, scoreCandidatesWithAI } from "@/lib/hunter-ai";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const jobId = String(searchParams.get("jobId") || "").trim();
  const trackClick = searchParams.get("trackClick") === "1";

  if (!jobId) {
    return NextResponse.json({ success: false, message: "jobId is required" }, { status: 400 });
  }

  const job = trackClick ? recordJobClick(jobId) : getJobPostById(jobId);
  if (!job) {
    return NextResponse.json({ success: false, message: "Job post not found" }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    data: {
      jobId: job.jobId,
      jobTitle: job.jobTitle,
      location: job.location,
      experience: job.experience,
      jobDescription: job.jobDescription,
    },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const jobId = String(body.jobId || "").trim();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();

    if (!jobId || !name || !email || !phone) {
      return NextResponse.json(
        { success: false, message: "Job ID, Full Name, Email, and Phone are required." },
        { status: 400 }
      );
    }

    const result = submitLocalJobApplication({
      jobId,
      name,
      email,
      phone,
      linkedinUrl: body.linkedinUrl,
      location: body.location,
      company: body.company,
      currentTitle: body.currentTitle,
      experience: body.experience,
      resumeLink: body.resumeLink,
      resumeText: body.resumeText,
      resumeFileName: body.resumeFileName,
    });

    // If test OpenRouter key is configured, also score this Job Post applicant with real AI
    if (getHunterOpenRouterKey()) {
      try {
        const snippet = [
          body.currentTitle ? `${body.currentTitle}` : "",
          body.company ? `at ${body.company}` : "",
          body.experience ? `Experience: ${body.experience}` : "",
          body.location ? `Location: ${body.location}` : "",
          body.resumeText ? `Resume: ${String(body.resumeText).slice(0, 2500)}` : "",
        ]
          .filter(Boolean)
          .join(" · ");
        const scored = await scoreCandidatesWithAI(
          `${result.job.jobTitle}\n${result.job.jobDescription}`,
          [{ Name: name, Snippet: snippet }]
        );
        if (scored[0] && result.hunterCandidateId) {
          updateHunterCandidate(result.hunterCandidateId, {
            score: scored[0].Score,
            justification: scored[0].Justification,
            notes: `[AI Scored ${scored[0].Score}/10] ${scored[0].Justification}`,
          });
        }
      } catch {
        // Non-blocking fallback to local score
      }
    }

    return NextResponse.json({
      success: true,
      updated: result.updated,
      message: result.updated
        ? "Your application details have been updated!"
        : "Your application has been submitted!",
      data: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Failed to submit application." },
      { status: 500 }
    );
  }
}
