import { test } from "node:test";
import assert from "node:assert/strict";
import { idTakenByEarlierRow, nextRequisitionId } from "../src/lib/requisition-id.ts";

test("numbering continues from the highest ID, not the row count", () => {
  // The list that produced the real duplicates: 17 rows numbered 006-022.
  const ids = Array.from({ length: 17 }, (_, i) => `REQ-2026-${String(i + 6).padStart(3, "0")}`);
  assert.equal(nextRequisitionId(["ID", ...ids], 2026), "REQ-2026-023");
  assert.equal(nextRequisitionId(["REQ-2026-003", "REQ-2026-010"], 2026), "REQ-2026-011", "deleted rows are not reused");
});

test("each year starts again and odd values are ignored", () => {
  assert.equal(nextRequisitionId(["REQ-2026-036"], 2027), "REQ-2027-001");
  assert.equal(nextRequisitionId([], 2026), "REQ-2026-001");
  assert.equal(nextRequisitionId([null, "", "req-2026-007 ", "REQ-2026-x", 12], 2026), "REQ-2026-008");
  assert.equal(nextRequisitionId(["REQ-2026-999"], 2026), "REQ-2026-1000");
});

test("only the later of two rows sharing an ID has to renumber", () => {
  const column = ["ID", "REQ-2026-027", "REQ-2026-027", "REQ-2026-028"];
  assert.equal(idTakenByEarlierRow(column, 2), false);
  assert.equal(idTakenByEarlierRow(column, 3), true);
  assert.equal(idTakenByEarlierRow(column, 4), false);
});
