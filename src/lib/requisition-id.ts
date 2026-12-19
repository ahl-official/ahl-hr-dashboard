// Requisition numbering. Pure, so it is unit-tested; fms-sheets.ts does the sheet I/O.

/**
 * The next free ID for the year: highest number in use + 1. Counting rows instead reuses numbers whenever
 * the list does not start at 001 or a row was deleted.
 */
export function nextRequisitionId(existingIds: unknown[], year: number): string {
  const pattern = new RegExp(`^REQ-${year}-(\\d+)$`, "i");
  let max = 0;
  for (const id of existingIds) {
    const match = String(id ?? "").trim().match(pattern);
    if (match) max = Math.max(max, parseInt(match[1], 10));
  }
  return `REQ-${year}-${String(max + 1).padStart(3, "0")}`;
}

/** True when an earlier row already holds this row's ID (two servers numbering at the same moment). */
export function idTakenByEarlierRow(columnA: unknown[], rowNumber: number): boolean {
  const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
  const id = norm(columnA[rowNumber - 1]);
  return Boolean(id) && columnA.slice(0, rowNumber - 1).some((v) => norm(v) === id);
}

/** Sheet header for each requisition field that can be edited. */
export const REQUISITION_FIELD_HEADERS: Record<string, string> = {
  jobTitle: "Job Title", department: "Department", hiringManager: "Hiring Manager", jobLevel: "Job Level",
  employmentType: "Employment Type", location: "Location", deadline: "Deadline", reason: "Reason", status: "Status",
  hiredDate: "Hired Date", filledByCandidateId: "Filled By Candidate ID", brand: "Brand", minExp: "Min Exp",
  maxExp: "Max Exp", openings: "Openings", budget: "Budget", workLocation: "Work Location",
  requiredSkills: "Required Skills", recruiterName: "Recruiter Name", priority: "Priority",
  targetStart: "Target Start", jobDescription: "Job Description", notes: "Notes",
};
