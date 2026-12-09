# AHL HR Command Center — Project Handover & Architecture Document

**Document Version:** 1.0  
**Generated:** November 30, 2026  
**Project Path:** `c:\Users\admin\Downloads\Integration HR DB\ahl-hr-dashboard`  
**Primary Framework:** Next.js 16.3.6 (App Router, Turbopack) · React 19 · Tailwind CSS · TypeScript 5.7  

---

## 1. Executive Summary & Overview

The **American Hairline (AHL) HR Command Center** is an end-to-end human resources and recruitment operations platform designed for rapid talent acquisition, automated screening, custom AI candidate sourcing, and skills assessment generation. 

During our development and integration sessions, we completely re-architected the recruitment workflow, transitioning the platform into a unified **Tri-Channel Candidate Acquisition System** with direct resume parsing, local and cloud-resilient storage, position kit assessments, and an interactive Candidate 360° management interface.

---

## 2. Core Architectural Pillars

### 2.1 The Tri-Channel Candidate Acquisition Pipeline
Candidates enter the system through three distinct channels, unified in the **Candidate Applications Tab**:

```
                              ┌─────────────────────────────────────────┐
                              │     Candidate Acquisition Channels      │
                              └────────────────────┬────────────────────┘
                                                   │
         ┌─────────────────────────────────────────┼────────────────────────────────────────┐
         │                                         │                                        │
         ▼                                         ▼                                        ▼
┌──────────────────┐                     ┌──────────────────┐                     ┌──────────────────┐
│  Job Post Form   │                     │    Manual Add    │                     │     AI Hunt      │
│ (/apply/[jobId]) │                     │  (HR Recruiter)  │                     │ (Outbound Talent)│
└────────┬─────────┘                     └────────┬─────────┘                     └────────┬─────────┘
         │ Inbound Applicant                      │ Recruiter Direct Entry                 │ SerpAPI / Sourcing
         │ PDF Resume Upload                      │ PDF Resume Upload                      │ Auto-Scored Profile
         ▼                                        ▼                                        ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 Recruitment: Candidate Applications                               │
│  [Source Filter: All 3 Sources (Default) | Job Post Form (First) | Manual Add | AI Hunt (Last)]   │
└──────────────────────────────────────────────────┬────────────────────────────────────────────────┘
                                                   │
                                                   ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       Pipeline FMS Integration                                    │
│           Stage Progression: Sourced ➔ Screen ➔ Tech ➔ Culture ➔ Offer ➔ Hired / Rejected          │
└───────────────────────────────────────────────────────────────────────────────────────────────────┘
```

1. **Job Post Form (`/apply/[jobId]`)**:
   - Inbound public application portal for active requisitions.
   - Candidates directly upload their PDF resume.
   - Real-time text extraction parses text content and computes initial AI compatibility matching against requisition requirements.
   - Applicants automatically appear at the **top** of the HR dashboard candidate stream.

2. **Manual Recruiter Entry (+ Add Candidate Modal)**:
   - Recruiter-driven intake form inside the dashboard.
   - Allows HR to attach a candidate directly to any open or active requisition with full metadata.
   - Direct PDF file uploader replacing external Google Drive link inputs.

3. **AI Hunt (Outbound Automated Sourcing)**:
   - Sourced via external web queries, Google Custom Search, SerpAPI, or in-memory seed talent.
   - Placed at the **end** of the candidate list to prioritize inbound candidates who applied directly.
   - Card-level resume attachment allowing HR to upload or update resume files for hunted candidates at any time.

---

## 3. Key Decisions & Technical Evolution

### 3.1 Direct PDF Resume Uploads (Retiring Google Drive Links)
- **Previous State:** The system prompted users for Google Drive / portfolio links or public file URLs. Many shared links were restricted, private, or required external Google Workspace permissions, leading to dead links and broken screening workflows.
- **Decision:** Removed all URL link input fields from both the public Job Post application form (`/apply/[jobId]`) and the internal "Add Candidate" modal. Replaced with direct client-side PDF file picker inputs (`accept=".pdf"`).

### 3.2 Resume Storage & Browser Rendering Engine (`openResumeInTab`)
- **Initial Problem:** PDFs uploaded through the API were initially stored in an in-memory server Map and served via a dynamic GET route `/api/recruitment/parse-resume?id=...`. Next.js server restarts, worker thread splits, or page refreshes caused `Failed to load PDF document` errors. Direct navigation to `data:application/pdf;base64,...` was blocked by modern browser security sandboxes.
- **Solution:** 
  1. Converted uploaded PDF bytes to Base64 `data:` URIs stored directly in the candidate record (`resumeLink`).
  2. Implemented `openResumeInTab(dataUrl, fileName)` in `CandidateApplicationsTab.tsx` and related components:
     - Converts the `data:application/pdf;base64` string into a binary `Blob`.
     - Generates a local browser `blob:http://localhost:3000/...` object URL.
     - Spawns a clean browser window tab displaying the native PDF viewer.

### 3.3 Server-Side PDF Parsing via `unpdf`
- **Implementation:** Created `/api/recruitment/parse-resume` using the `unpdf` library (lightweight, zero-native-dependency PDF.js wrapper).
- **Process:**
  - Ingests `multipart/form-data` file payload.
  - Extracts raw text page-by-page.
  - Returns `{ fileName, fileUrl (base64 data URI), text }` to the client.
  - Passes extracted text into AI scoring models and candidate search indexing.

### 3.4 Visual Ordering & UX Prioritization
- **User Request:** By default, "All 3 Sources" must be selected, but applicants who proactively applied via the Job Post form must be shown first. AI Hunt candidates should be at the end.
- **Implementation:**
  - Source filter tabs reordered: `All 3 Sources` ➔ `Job Post Form` ➔ `Manual Add` ➔ `AI Hunt`.
  - In the unified candidate feed, candidates are partitioned into `jobPostHunterList`, `fmsManualList`, and `aiHuntList` before rendering, guaranteeing that direct applicants are addressed first.

### 3.5 Requisition Filter Guard Resolution
- **Bug Fixed:** In the "Add Candidate" modal, candidates failed to save silently.
- **Root Cause:** The requisition dropdown was strictly filtering for `status === "open"`. However, requisition stores frequently contained uppercase `"Open"` or localized status strings, leaving the dropdown empty. A validation guard (`if (!formReqId) return`) blocked submission silently.
- **Fix:** Relaxed the filter to display all valid requisitions regardless of case/status, and surfaced clear form validation indicators.

### 3.6 File Picker Background Refresh Race Condition
- **Bug Fixed:** Selecting a file in the OS native file dialog triggered background data fetching that reset modal inputs.
- **Root Cause:** A `window.addEventListener("focus")` listener was re-fetching candidate data whenever the browser regained focus from the file dialog.
- **Fix:** Switched from `focus` to `document.visibilitychange`, preventing re-fetches when interacting with local operating system dialogs.

### 3.7 Resilient In-Memory State (`globalThis` Caching)
- To prevent Next.js Hot Module Replacement (HMR) from wiping candidate records, both `fms-candidates-store.ts` and `hunter-local-store.ts` bind their in-memory data structures to `globalThis.__ahlFmsCandidatesCache` and `globalThis.__ahlHunterCandidatesStore`. The app works fully offline and without requiring Google Cloud service account keys.

### 3.8 Position Kits Relocation
- Position Kits / ICPs (Ideal Candidate Profiles) were migrated from the cluttered Recruitment view into the dedicated **AI Tests** dashboard (`src/app/(app)/ai-tests/page.tsx`), grouping test generation, assessment links, and role scoring kits under one cohesive testing suite.

---

## 4. Comprehensive File Map & Modifications

### 4.1 Created / Untracked Files

| Path | Purpose |
| :--- | :--- |
| `src/app/apply/[jobId]/page.tsx` | Public inbound candidate application page with live job details, skill checklist, and direct PDF upload. |
| `src/app/api/recruitment/apply/route.ts` | Ingestion endpoint for job post applications; extracts text, computes match score, stores candidate. |
| `src/app/api/recruitment/parse-resume/route.ts` | Standalone endpoint using `unpdf` to extract text from uploaded PDF resumes and convert them to Base64 data URLs. |
| `src/app/api/recruitment/hunter/route.ts` | Controller for AI Hunt sourcing queries, manual Hunter additions, and candidate card updates. |
| `src/lib/hunter-local-store.ts` | Local in-memory repository for Job Post and Hunter candidates, seeded with demo applicants and full CRUD methods. |
| `src/lib/hunter-sheets.ts` | Google Sheets adapter for Hunter candidates (bypassed smoothly when running in local-only fallback mode). |
| `src/lib/hunter-ai.ts` | AI search parsing and scoring helpers for candidate sourcing. |
| `src/components/recruitment/CandidateHunterTab.tsx` | Dedicated Hunter sourcing UI component. |
| `.antigravityignore` | Build and search index exclusions. |

### 4.2 Modified Core Files

| Path | Key Changes |
| :--- | :--- |
| `src/components/recruitment/CandidateApplicationsTab.tsx` | Full integration of all 3 candidate sources, tab reordering, `openResumeInTab` blob generation, card-level PDF uploads, 360° drawer resume section, and requisition dropdown fix. |
| `src/lib/fms-candidates-store.ts` | Updated `FmsCandidate` interface to include `resumeLink`, `resumeFileName`, and `resumeText`. Added `globalThis` cache persistence. |
| `src/app/(app)/ai-tests/page.tsx` | Integrated Position Kits management, test creation, and candidate assessment workflows. |
| `src/app/(app)/recruitment/page.tsx` | Sub-navigation updates, removing legacy kits view and wiring unified source views. |
| `src/app/api/recruitment/generate/route.ts` | AI test generator endpoint linking candidate profile data with requisition criteria. |
| `src/app/api/recruitment/submit/route.ts` | Candidate assessment submission handler. |
| `src/app/test/[id]/page.tsx` | Candidate-facing interactive test execution page. |
| `src/lib/hireos-ai.ts` | AI prompts and response parsing for resume evaluation and scoring. |
| `src/lib/hireos-sheets.ts` | Fallback resilience for Google Sheets when credentials are not present locally. |

---

## 5. Key API Endpoints & Contracts

### `POST /api/recruitment/parse-resume`
Extracts text and packages PDF bytes into a base64 data URI.
- **Request:** `FormData` containing `file: File (PDF)`.
- **Response:**
  ```json
  {
    "success": true,
    "fileName": "John_Doe_Resume.pdf",
    "fileUrl": "data:application/pdf;base64,JVBERi0xLjQK...",
    "text": "Extracted text content from resume..."
  }
  ```

### `POST /api/recruitment/apply`
Handles public job post form submissions.
- **Request Body (JSON):**
  ```json
  {
    "jobId": "JOB-LOCAL-101",
    "name": "Jane Smith",
    "email": "jane@example.com",
    "phone": "+91 9876543210",
    "currentLocation": "Mumbai",
    "experience": "3 years",
    "resumeLink": "data:application/pdf;base64,...",
    "resumeFileName": "Jane_Resume.pdf",
    "resumeText": "Full extracted resume text..."
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "candidateId": "HNT-JP-104",
    "hunterCandidateId": "HNT-JP-104",
    "aiScore": 88
  }
  ```

### `GET /api/recruitment/hunter`
Retrieves all Job Post applicants and AI Hunt candidates.
- **Query Params:** `action=candidates` or `action=job-posts`
- **Response:** Array of `HunterCandidate` objects.

### `GET /api/recruitment/candidates-fms`
Retrieves all candidates currently in the Pipeline FMS.

---

## 6. How to Run & Verify Locally

### 6.1 Prerequisites
- **Node.js:** v20.x or higher
- **npm:** v10.x or higher

### 6.2 Development Mode
Run the following commands in your terminal:

```cmd
cd "c:\Users\admin\Downloads\Integration HR DB\ahl-hr-dashboard"
npm run dev
```

The Next.js Turbopack development server will start at:
- **HR Dashboard:** [http://localhost:3000](http://localhost:3000)
- **Candidate Job Application Page:** [http://localhost:3000/apply/JOB-LOCAL-101](http://localhost:3000/apply/JOB-LOCAL-101)

### 6.3 Verification Checks
- **Type Safety Check:**
  ```bash
  npx tsc --noEmit
  ```
  *(Confirmed exit code 0: no TypeScript errors across the entire codebase)*
- **Production Build Test:**
  ```bash
  npm run build
  ```

---

## 7. Current System Status & Verification Checklist

| Feature | Status | Verification Note |
| :--- | :---: | :--- |
| **Public Application Form** | ✅ Operational | Direct PDF upload functional; URL input removed; resumes parse automatically. |
| **Candidate Applications List** | ✅ Operational | Filter order: All ➔ Job Post ➔ Manual Add ➔ AI Hunt. Applicants appear at top. |
| **PDF Resume Viewer** | ✅ Operational | Uses `openResumeInTab` Blob conversion; no `Failed to load PDF document` errors. |
| **Card-Level Resume Upload** | ✅ Operational | Recruiter can upload/replace PDF directly on any candidate card. |
| **Candidate 360° Drawer** | ✅ Operational | Resume & CV section visible with download/preview buttons. |
| **Manual Add Candidate** | ✅ Operational | All requisitions loaded; validates correctly and saves without data loss. |
| **Position Kits & AI Tests** | ✅ Operational | Successfully migrated to AI Tests tab; generation route functional. |
| **Local Fallback Mode** | ✅ Operational | Works 100% offline without `service account.json` using `globalThis` caches. |

---

## 8. Recommendations for Production Deployment

1. **Cloud Blob Storage for Resumes:**  
   Currently, resumes are stored in-memory as Base64 data strings. For production scale with hundreds of candidates, upload the raw PDF buffer to an S3 bucket, Cloudflare R2, or Google Cloud Storage, and store the resulting authenticated URL in the candidate's `resumeLink` field.
2. **Google Cloud Service Account Configuration:**  
   To enable persistent 2-way Google Sheets synchronization, add your Google Cloud credentials to `service account.json` or configure the `.env.local` service account variables as documented in `.env.example`.
3. **OCR for Scanned Image Resumes:**  
   `unpdf` efficiently extracts text from digital PDF documents. For scanned image PDFs or flattened documents, consider piping the buffer through an OCR layer (e.g., Tesseract.js or Google Document AI).

---
*End of Handover Document.*
