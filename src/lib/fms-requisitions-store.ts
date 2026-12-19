import type { FmsRequisition } from "@/types/fms";
import { getLiveRequisitions, createRequisition, updateRequisition } from "./fms-sheets";
import extractedData from "./fms-extracted-data.json";

// In-memory cache for fast local access and mutations
let cachedRequisitions: FmsRequisition[] | null = null;
let cachedAt = 0;
// Each server keeps its own copy, so it must be re-read to see requisitions added through another one.
const CACHE_TTL_MS = 30_000;

function parseRequisitionsFromExtractedData(): FmsRequisition[] {
  const rows = (extractedData as any)["Requisitions"] || [];
  if (!rows || rows.length <= 1) return [];

  const headers = (rows[0] as string[]).map((h) => String(h || "").trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name.toLowerCase());

  const idCol = idx("id");
  const titleCol = idx("job title");
  const deptCol = idx("department");
  const mgrCol = idx("hiring manager");
  const levelCol = idx("job level");
  const typeCol = idx("employment type");
  const locCol = idx("location");
  const deadCol = idx("deadline");
  const reasonCol = idx("reason");
  const statusCol = idx("status");
  const dateCol = idx("created date");
  const hiredCol = idx("hired date");
  const brandCol = idx("brand");
  const minExpCol = idx("min exp");
  const maxExpCol = idx("max exp");
  const openingsCol = idx("openings");
  const budgetCol = idx("budget");
  const workLocCol = idx("work location");
  const skillsCol = idx("required skills");
  const recruiterCol = idx("recruiter name");
  const priorityCol = idx("priority");
  const targetCol = idx("target start");
  const descCol = idx("job description");
  const notesCol = idx("notes");

  const list: FmsRequisition[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const id = String(row[idCol] || "").trim();
    if (!id) continue;

    list.push({
      id,
      jobTitle: String(row[titleCol] || "").trim() || "Untitled Position",
      department: String(row[deptCol] || "").trim() || "Operations",
      hiringManager: String(row[mgrCol] || "").trim(),
      jobLevel: String(row[levelCol] || "").trim() || "Mid",
      employmentType: String(row[typeCol] || "").trim() || "Full-time",
      location: String(row[locCol] || "").trim() || "Mumbai",
      deadline: String(row[deadCol] || "").trim(),
      reason: String(row[reasonCol] || "").trim() || "Replacement",
      status: (String(row[statusCol] || "Open").trim() as any) || "Open",
      createdDate: String(row[dateCol] || "").trim() || new Date().toISOString().slice(0, 10),
      hiredDate: String(row[hiredCol] || "").trim(),
      brand: (String(row[brandCol] || "ahl").trim().toLowerCase() as any) || "ahl",
      minExp: String(row[minExpCol] || "0").trim(),
      maxExp: String(row[maxExpCol] || "3").trim(),
      openings: Number(row[openingsCol]) || 1,
      budget: String(row[budgetCol] || "").trim(),
      workLocation: String(row[workLocCol] || "").trim(),
      requiredSkills: String(row[skillsCol] || "").trim(),
      recruiterName: String(row[recruiterCol] || "").trim(),
      priority: (String(row[priorityCol] || "Medium").trim() as any) || "Medium",
      targetStart: String(row[targetCol] || "").trim(),
      jobDescription: String(row[descCol] || "").trim(),
      notes: String(row[notesCol] || "").trim(),
    });
  }

  return list;
}

/**
 * Initializes and returns all job requisitions from cache, sheet, or seed snapshot.
 */
export async function getFmsRequisitionsStore(): Promise<FmsRequisition[]> {
  if (cachedRequisitions && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedRequisitions;
  }

  try {
    const sheetData = await getLiveRequisitions();
    if (sheetData.length > 0) {
      cachedRequisitions = sheetData;
      cachedAt = Date.now();
      return cachedRequisitions;
    }
  } catch (err) {
    console.warn("[fms-requisitions-store] Live read failed, using the last known list:", err);
  }

  // Not cached, so the next request tries the sheet again.
  return cachedRequisitions ?? parseRequisitionsFromExtractedData();
}

/**
 * Returns summary metrics for all requisitions.
 */
export async function getFmsRequisitionsStats() {
  const all = await getFmsRequisitionsStore();
  const openList = all.filter((r) => r.status.toLowerCase() === "open");
  const filledList = all.filter((r) => r.status.toLowerCase() === "filled" || r.status.toLowerCase() === "closed");
  const highPriority = openList.filter((r) => r.priority.toLowerCase() === "high");
  const totalOpenings = openList.reduce((acc, r) => acc + (Number(r.openings) || 1), 0);

  return {
    total: all.length,
    open: openList.length,
    filled: filledList.length,
    highPriority: highPriority.length,
    totalOpenings,
  };
}

/**
 * Creates a new requisition in the sheet, which assigns its ID. Throws when it could not be saved.
 */
export async function addFmsRequisitionStore(
  input: Omit<FmsRequisition, "id" | "createdDate">
): Promise<FmsRequisition> {
  const record = {
    ...input,
    status: input.status || "Open",
    openings: Number(input.openings) || 1,
    priority: input.priority || "Medium",
    brand: input.brand || "ahl",
  };
  const { id } = await createRequisition(record);
  cachedAt = 0; // re-read the list next time
  return { ...record, id, createdDate: new Date().toISOString().slice(0, 10) };
}

/**
 * Updates an existing requisition's status, priority, or fields. Throws when it could not be saved.
 */
export async function updateFmsRequisitionStore(
  id: string,
  updates: Partial<FmsRequisition>
): Promise<FmsRequisition | null> {
  const current = (await getFmsRequisitionsStore()).find((r) => r.id === id);
  if (!current) return null;
  const { success } = await updateRequisition(id, updates);
  if (!success) return null;
  cachedAt = 0;
  return { ...current, ...updates, id };
}
