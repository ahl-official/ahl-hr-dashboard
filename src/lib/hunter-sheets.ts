import "server-only";

import fs from "fs";
import path from "path";
import { googleRequest } from "./google-auth";
import type { HunterCandidate, HunterStatus, JobApplicant, LocalJobPost } from "./hunter-local-store";

const SHEETS_BASE = "https://sheets.googleapis.com/v4/spreadsheets";

export function getHunterSpreadsheetId(): string {
  return process.env.HR_HUNTER_SPREADSHEET_ID?.trim() || "";
}

export function isHunterSheetsConfigured(): boolean {
  const sheetId = getHunterSpreadsheetId();
  if (!sheetId) return false;
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim()) return true;
  const localKey = path.join(process.cwd(), "service account.json");
  return fs.existsSync(localKey);
}

async function getValues(range: string): Promise<unknown[][]> {
  const ssId = getHunterSpreadsheetId();
  const url = `${SHEETS_BASE}/${ssId}/values/${encodeURIComponent(range)}?majorDimension=ROWS&valueRenderOption=UNFORMATTED_VALUE`;
  const res = await googleRequest<{ values?: unknown[][] }>(url);
  return res.values || [];
}

async function appendValues(range: string, values: unknown[][]) {
  const ssId = getHunterSpreadsheetId();
  const url = `${SHEETS_BASE}/${ssId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
  return googleRequest<any>(url, {
    method: "POST",
    body: JSON.stringify({ range, majorDimension: "ROWS", values }),
  });
}

async function updateValues(range: string, values: unknown[][]) {
  const ssId = getHunterSpreadsheetId();
  const url = `${SHEETS_BASE}/${ssId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`;
  return googleRequest<any>(url, {
    method: "PUT",
    body: JSON.stringify({ range, majorDimension: "ROWS", values }),
  });
}

function detectSourceFromRow(category: string, justification: string): HunterCandidate["source"] {
  const j = justification.toLowerCase();
  const c = category.toLowerCase();
  if (j.includes("direct") || j.includes("applied") || c.includes("direct applicant")) return "Job Post";
  if (j.includes("manual")) return "Manual";
  return "AI Hunt";
}

export async function listSheetCandidates(): Promise<HunterCandidate[]> {
  const rows = await getValues("Sheet1!A:K");
  if (rows.length <= 1) return [];

  const headers = rows[0].map((h) => String(h || "").trim());
  const idx = (name: string) => headers.indexOf(name);

  const nameI = idx("Name");
  const linkI = idx("ProfileLink");
  const snippetI = idx("Snippet");
  const statusI = idx("Status");
  const notesI = idx("Notes");
  const scoreI = idx("Score");
  const justI = idx("Justification");
  const catI = idx("Category");
  const dateI = idx("DateAdded");
  const emailI = idx("Email");
  const phoneI = idx("Phone");

  const list: HunterCandidate[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const name = String(r[nameI] || "").trim();
    if (!name) continue;
    const category = String(r[catI] || "General").trim();
    const justification = String(r[justI] || "").trim();
    const profileLink = String(r[linkI] || "").trim();

    list.push({
      id: `ROW-${i + 1}`,
      name,
      profileLink,
      email: emailI >= 0 ? String(r[emailI] || "").trim() : "",
      phone: phoneI >= 0 ? String(r[phoneI] || "").trim() : "",
      snippet: String(r[snippetI] || "").trim(),
      status: (String(r[statusI] || "").trim() as HunterStatus) || "",
      notes: String(r[notesI] || "").trim(),
      score: Number(r[scoreI]) || 0,
      justification,
      category,
      dateAdded: String(r[dateI] || "").trim() || new Date().toISOString().slice(0, 10),
      source: detectSourceFromRow(category, justification),
    });
  }

  return list.sort((a, b) => b.score - a.score);
}

export async function appendSheetCandidates(candidates: HunterCandidate[]): Promise<number> {
  const rows = await getValues("Sheet1!A:K");
  const headers = (rows[0] || ["Name", "ProfileLink", "Snippet", "Status", "Notes", "Score", "Justification", "Category", "DateAdded", "Email", "Phone"]).map((h) =>
    String(h || "").trim()
  );
  const linkI = headers.indexOf("ProfileLink");
  const existingLinks = new Set<string>();
  if (linkI >= 0) {
    for (let i = 1; i < rows.length; i++) {
      const l = String(rows[i][linkI] || "").trim().toLowerCase();
      if (l) existingLinks.add(l);
    }
  }

  const toAppend: unknown[][] = [];
  for (const c of candidates) {
    const linkKey = c.profileLink.trim().toLowerCase();
    if (linkKey && existingLinks.has(linkKey)) continue;
    if (linkKey) existingLinks.add(linkKey);

    const map: Record<string, unknown> = {
      Name: c.name,
      ProfileLink: c.profileLink,
      Snippet: c.snippet,
      Status: c.status,
      Notes: c.notes,
      Score: c.score,
      Justification: c.justification,
      Category: c.category,
      DateAdded: c.dateAdded,
      Email: c.email,
      Phone: c.phone,
    };
    toAppend.push(headers.map((h) => map[h] ?? ""));
  }

  if (toAppend.length > 0) {
    await appendValues("Sheet1!A:K", toAppend);
  }
  return toAppend.length;
}

export async function updateSheetCandidate(
  rowId: string,
  updates: Partial<Pick<HunterCandidate, "status" | "notes" | "email" | "phone">>
): Promise<boolean> {
  const match = rowId.match(/^ROW-(\d+)$/);
  if (!match) return false;
  const rowNum = Number(match[1]);

  const rows = await getValues("Sheet1!A1:K1");
  const headers = (rows[0] || []).map((h) => String(h || "").trim());
  const currentRow = (await getValues(`Sheet1!A${rowNum}:K${rowNum}`))[0] || [];
  const padded: unknown[] = headers.map((_, idx) => currentRow[idx] ?? "");

  const setCol = (colName: string, val: unknown) => {
    const idx = headers.indexOf(colName);
    if (idx >= 0 && val !== undefined) padded[idx] = val ?? "";
  };

  setCol("Status", updates.status);
  setCol("Notes", updates.notes);
  setCol("Email", updates.email);
  setCol("Phone", updates.phone);

  await updateValues(`Sheet1!A${rowNum}:K${rowNum}`, [padded]);
  return true;
}

export async function listSheetJobPosts(): Promise<LocalJobPost[]> {
  const [jobRows, appRows] = await Promise.all([
    getValues("Job_Posts!A:M").catch(() => []),
    getValues("Job_Applicants!A:N").catch(() => []),
  ]);

  if (jobRows.length <= 1) return [];
  const jHeaders = jobRows[0].map((h) => String(h || "").trim());
  const jObj = (r: unknown[]) => {
    const o: Record<string, any> = {};
    jHeaders.forEach((h, i) => {
      if (h) o[h] = r[i];
    });
    return o;
  };

  const applicantsByJob: Record<string, JobApplicant[]> = {};
  if (appRows.length > 1) {
    const aHeaders = appRows[0].map((h) => String(h || "").trim());
    for (let i = 1; i < appRows.length; i++) {
      const a: Record<string, any> = {};
      aHeaders.forEach((h, idx) => {
        if (h) a[h] = appRows[i][idx];
      });
      const jobId = String(a["Job ID"] || "").trim();
      if (!jobId) continue;
      if (!applicantsByJob[jobId]) applicantsByJob[jobId] = [];
      applicantsByJob[jobId].push({
        applicationId: String(a["Application ID"] || ""),
        jobId,
        name: String(a["Candidate Name"] || ""),
        email: String(a["Email"] || ""),
        phone: String(a["Phone"] || ""),
        linkedinUrl: String(a["LinkedIn URL"] || ""),
        location: String(a["Current Location"] || ""),
        company: String(a["Current Company"] || ""),
        currentTitle: String(a["Current Job Title"] || ""),
        experience: String(a["Experience"] || ""),
        resumeLink: String(a["Resume Link"] || ""),
        appliedAt: String(a["Applied At"] || ""),
        status: String(a["Application Status"] || "New"),
      });
    }
  }

  return jobRows
    .slice(1)
    .map(jObj)
    .filter((j) => String(j["Job ID"] || "").trim())
    .map((j) => {
      const jobId = String(j["Job ID"] || "").trim();
      const clicks = Number(j["Application Link Clicks"] || 0);
      const apps = Number(j["Applications Count"] || 0);
      const status: LocalJobPost["status"] =
        apps > 0 ? "Receiving Applications" : clicks > 0 ? "Posted" : "Not Posted";
      return {
        jobId,
        createdAt: String(j["Created At"] || ""),
        jobTitle: String(j["Job Title"] || "Job Opening"),
        location: String(j["Location"] || ""),
        experience: String(j["Experience"] || ""),
        jobDescription: String(j["Job Description"] || ""),
        applicationFormLink: `/apply/${jobId}`,
        applicationLinkClicks: clicks,
        applicationsCount: apps,
        submittedBy: String(j["Submitted By"] || "HR Team"),
        status,
        applicants: applicantsByJob[jobId] || [],
      };
    });
}
