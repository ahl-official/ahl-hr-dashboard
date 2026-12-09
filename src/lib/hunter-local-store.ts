export type HunterStatus =
  | ""
  | "To Contact"
  | "Reached"
  | "Interested"
  | "On Hold"
  | "Not Interested"
  | "Interviewing"
  | "Rejected"
  | "Hired"
  | "Shortlisted"
  | "Shortlisted to FMS"
  | "Dismissed";

export interface HunterCandidate {
  id: string;
  name: string;
  profileLink: string;
  email: string;
  phone: string;
  snippet: string;
  status: HunterStatus;
  notes: string;
  score: number;
  justification: string;
  category: string;
  dateAdded: string;
  source: "AI Hunt" | "Job Post" | "Manual";
  requisitionId?: string;
  fmsCandidateId?: string;
  resumeLink?: string;
  resumeFileName?: string;
  resumeText?: string;
}

export interface JobApplicant {
  applicationId: string;
  jobId: string;
  name: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  location: string;
  company: string;
  currentTitle: string;
  experience: string;
  resumeLink: string;
  appliedAt: string;
  status: string;
}

export interface LocalJobPost {
  jobId: string;
  createdAt: string;
  jobTitle: string;
  location: string;
  experience: string;
  jobDescription: string;
  applicationFormLink: string;
  applicationLinkClicks: number;
  applicationsCount: number;
  submittedBy: string;
  status: "Not Posted" | "Posted" | "Receiving Applications";
  applicants: JobApplicant[];
}

export interface HuntRunResult {
  query: string;
  maxPages: number;
  totalFound: number;
  newAdded: number;
  candidates: HunterCandidate[];
}

const todayStr = () => new Date().toISOString().slice(0, 10);

const SEED_CANDIDATES: HunterCandidate[] = [
  {
    id: "HNT-1001",
    name: "Rohan Deshmukh",
    profileLink: "https://in.linkedin.com/in/rohan-deshmukh-ahl",
    email: "rohan.deshmukh@example.com",
    phone: "9820411223",
    snippet: "Senior Hair & Aesthetics Clinic Consultant at RichFeel · Mumbai · 5+ yrs consultative sales & PRP/hair restoration counseling.",
    status: "To Contact",
    notes: "Strong aesthetics closing background in Mumbai.",
    score: 9,
    justification: "5+ years in Mumbai hair restoration clinics with proven high-ticket consultation closing.",
    category: "Sales & Consultations",
    dateAdded: todayStr(),
    source: "AI Hunt",
    resumeLink: "https://in.linkedin.com/in/rohan-deshmukh-ahl",
    resumeFileName: "Rohan_Deshmukh_Clinic_Consultant_CV.pdf",
  },
  {
    id: "HNT-1002",
    name: "Priya Nair",
    profileLink: "https://in.linkedin.com/in/priya-nair-clinic",
    email: "",
    phone: "",
    snippet: "Patient Counselor & CRM Lead at Kaya Skin Clinic · Mumbai · 4 yrs walk-in counseling, follow-ups & retention.",
    status: "",
    notes: "",
    score: 8,
    justification: "Direct dermatology/aesthetic clinic counseling experience matching client retention KPIs.",
    category: "Front Desk & Guest Experience",
    dateAdded: todayStr(),
    source: "AI Hunt",
    resumeLink: "https://in.linkedin.com/in/priya-nair-clinic",
    resumeFileName: "Priya_Nair_Counselor_Profile.pdf",
  },
  {
    id: "HNT-1003",
    name: "Dr. Kabir Malhotra",
    profileLink: "https://in.linkedin.com/in/kabir-malhotra-trichology",
    email: "",
    phone: "",
    snippet: "Clinical Trichologist & Hair Specialist · Delhi NCR · 6 yrs scalp diagnostics, non-surgical hair systems & client care.",
    status: "Interested",
    notes: "Open to relocating or leading Delhi clinic.",
    score: 9,
    justification: "Hands-on trichology & hair replacement specialist with 6 years clinical experience.",
    category: "Trichology & Clinical",
    dateAdded: todayStr(),
    source: "AI Hunt",
    resumeLink: "https://in.linkedin.com/in/kabir-malhotra-trichology",
    resumeFileName: "Dr_Kabir_Malhotra_Trichology_CV.pdf",
  },
  {
    id: "HNT-1004",
    name: "Ananya Verma",
    profileLink: "https://in.linkedin.com/in/ananya-verma-salon",
    email: "",
    phone: "",
    snippet: "Senior Hair Stylist & Patch Specialist · Bengaluru · 4 yrs custom hair systems, bonding & salon guest experience.",
    status: "",
    notes: "",
    score: 7,
    justification: "Solid salon & hair system styling experience; strong fit for Hair Specialists & Stylists.",
    category: "Hair Specialists & Stylists",
    dateAdded: todayStr(),
    source: "AI Hunt",
    resumeLink: "https://in.linkedin.com/in/ananya-verma-salon",
    resumeFileName: "Ananya_Verma_Hair_Specialist_CV.pdf",
  },
  {
    id: "HNT-JP-101",
    name: "Sneha Kulkarni",
    profileLink: "https://www.linkedin.com/in/sneha-kulkarni-demo",
    email: "sneha.k@example.com",
    phone: "9819554433",
    snippet: "Applied for Hair Transplant & Aesthetics Consultant · Clinic Relationship Manager at Bodycraft Clinic · 4 years · Andheri, Mumbai",
    status: "",
    notes: "",
    score: 9,
    justification: "Matched aesthetics, clinic, mumbai against role requirements (9/10).",
    category: "Sales & Consultations",
    dateAdded: todayStr(),
    source: "Job Post",
    resumeLink: "https://www.linkedin.com/in/sneha-kulkarni-demo",
    resumeFileName: "Sneha_Kulkarni_Resume.pdf",
  },
  {
    id: "HNT-JP-102",
    name: "Arjun Deshpande",
    profileLink: "https://www.linkedin.com/in/arjun-deshpande-demo",
    email: "arjun.d@example.com",
    phone: "9820778899",
    snippet: "Applied for Hair Transplant & Aesthetics Consultant · Senior Counselor at Oliva Skin & Hair · 3.5 years · Bandra, Mumbai",
    status: "",
    notes: "",
    score: 8,
    justification: "Matched hair, clinic, consultative sales in Mumbai against role requirements (8/10).",
    category: "Sales & Consultations",
    dateAdded: todayStr(),
    source: "Job Post",
    resumeLink: "https://www.linkedin.com/in/arjun-deshpande-demo",
    resumeFileName: "Arjun_Deshpande_Resume.pdf",
  },
  {
    id: "HNT-JP-103",
    name: "Riya Chatterjee",
    profileLink: "https://www.linkedin.com/in/riya-chatterjee-demo",
    email: "riya.c@example.com",
    phone: "9811223344",
    snippet: "Applied for CRM & Guest Retention Executive · Front Desk & Appointment Coordinator at VLCC · 2 years · South Delhi",
    status: "",
    notes: "",
    score: 8,
    justification: "Matched crm, retention, clinic appointments in Delhi against role requirements (8/10).",
    category: "Front Desk & Guest Experience",
    dateAdded: todayStr(),
    source: "Job Post",
    resumeLink: "https://www.linkedin.com/in/riya-chatterjee-demo",
    resumeFileName: "Riya_Chatterjee_Resume.pdf",
  },
];

const SEED_JOB_POSTS: LocalJobPost[] = [
  {
    jobId: "JOB-LOCAL-101",
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    jobTitle: "Hair Transplant & Aesthetics Consultant",
    location: "Mumbai, India",
    experience: "3-5 years",
    jobDescription:
      "We are looking for a consultative Sales & Clinic Consultant in Mumbai with 3-5 years of experience in aesthetics, hair restoration, or dermatology clinics. Responsibilities include conducting client consultations, recommending tailored hair solutions, and driving monthly clinic conversion targets.",
    applicationFormLink: "/apply/JOB-LOCAL-101",
    applicationLinkClicks: 14,
    applicationsCount: 2,
    submittedBy: "HR Team",
    status: "Receiving Applications",
    applicants: [
      {
        applicationId: "APP-LOCAL-01",
        jobId: "JOB-LOCAL-101",
        name: "Sneha Kulkarni",
        email: "sneha.k@example.com",
        phone: "9819554433",
        linkedinUrl: "https://www.linkedin.com/in/sneha-kulkarni-demo",
        location: "Andheri, Mumbai",
        company: "Bodycraft Clinic",
        currentTitle: "Clinic Relationship Manager",
        experience: "4 years",
        resumeLink: "https://drive.google.com/example-resume-sneha",
        appliedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        status: "New",
      },
      {
        applicationId: "APP-LOCAL-02",
        jobId: "JOB-LOCAL-101",
        name: "Arjun Deshpande",
        email: "arjun.d@example.com",
        phone: "9820778899",
        linkedinUrl: "https://www.linkedin.com/in/arjun-deshpande-demo",
        location: "Bandra, Mumbai",
        company: "Oliva Skin & Hair",
        currentTitle: "Senior Counselor",
        experience: "3.5 years",
        resumeLink: "https://drive.google.com/example-resume-arjun",
        appliedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        status: "New",
      },
    ],
  },
  {
    jobId: "JOB-LOCAL-102",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    jobTitle: "CRM & Guest Retention Executive",
    location: "Delhi NCR, India",
    experience: "2-4 years",
    jobDescription:
      "Hiring a CRM & Guest Retention Executive for our Delhi NCR clinic to manage WhatsApp/CRM follow-ups, appointment scheduling, and post-procedure client care.",
    applicationFormLink: "/apply/JOB-LOCAL-102",
    applicationLinkClicks: 9,
    applicationsCount: 1,
    submittedBy: "HR Team",
    status: "Receiving Applications",
    applicants: [
      {
        applicationId: "APP-LOCAL-03",
        jobId: "JOB-LOCAL-102",
        name: "Riya Chatterjee",
        email: "riya.c@example.com",
        phone: "9811223344",
        linkedinUrl: "https://www.linkedin.com/in/riya-chatterjee-demo",
        location: "South Delhi",
        company: "VLCC Wellness",
        currentTitle: "Front Desk & Appointment Coordinator",
        experience: "2 years",
        resumeLink: "https://drive.google.com/example-resume-riya",
        appliedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
        status: "New",
      },
    ],
  },
];

// Persist in globalThis during dev so HMR does not wipe local state
const globalStore = globalThis as typeof globalThis & {
  __ahlHunterCandidates_v2?: HunterCandidate[];
  __ahlHunterJobPosts_v2?: LocalJobPost[];
};

function getCandidatesRef(): HunterCandidate[] {
  if (!globalStore.__ahlHunterCandidates_v2) {
    globalStore.__ahlHunterCandidates_v2 = [...SEED_CANDIDATES];
  }
  return globalStore.__ahlHunterCandidates_v2;
}

function getJobPostsRef(): LocalJobPost[] {
  if (!globalStore.__ahlHunterJobPosts_v2) {
    globalStore.__ahlHunterJobPosts_v2 = JSON.parse(JSON.stringify(SEED_JOB_POSTS)) as LocalJobPost[];
  }
  return globalStore.__ahlHunterJobPosts_v2!;
}

// Local pool of simulated LinkedIn profiles for realistic offline hunting
const LOCAL_TALENT_POOL = [
  { name: "Vikramaditya Joshi", city: "Mumbai", role: "Aesthetic Clinic Sales Manager", category: "Sales & Consultations", snippet: "Clinic Sales Manager at Oliva Skin & Hair · Mumbai · 5 yrs consultative selling, CRM & clinic revenue growth.", keywords: ["sales", "consultant", "clinic", "mumbai", "hair", "aesthetics", "crm"] },
  { name: "Meera Krishnan", city: "Mumbai", role: "Client Experience & CRM Executive", category: "Front Desk & Guest Experience", snippet: "Guest Relations & WhatsApp CRM Lead · Mumbai · 3 yrs appointment booking, retention & VIP clinic hospitality.", keywords: ["crm", "front desk", "guest", "whatsapp", "mumbai", "reception", "retention"] },
  { name: "Siddharth Kapoor", city: "Delhi", role: "Hair Replacement Stylist", category: "Hair Specialists & Stylists", snippet: "Master Hair Patch & System Stylist · Delhi NCR · 6 yrs non-surgical hair replacement, cutting & maintenance.", keywords: ["stylist", "hair", "patch", "delhi", "salon", "specialist"] },
  { name: "Dr. Nisha Hegde", city: "Bengaluru", role: "Clinical Trichologist", category: "Trichology & Clinical", snippet: "MBBS / Clinical Trichologist · Bengaluru · 4 yrs PRP therapy, scalp analysis & patient counseling.", keywords: ["trichology", "clinical", "doctor", "bengaluru", "scalp", "hair"] },
  { name: "Aarav Mehta", city: "Mumbai", role: "Performance Marketing & Reels Lead", category: "Digital Marketing & Creatives", snippet: "Digital Marketing Specialist · Mumbai · 4 yrs Meta Ads, clinic lead generation & short-form video funnels.", keywords: ["marketing", "digital", "reels", "meta", "mumbai", "creative"] },
  { name: "Tanvi Deshpande", city: "Pune", role: "HR & Talent Acquisition Partner", category: "Human Resources", snippet: "HR Generalist & Recruiter · Pune/Mumbai · 3 yrs salon & retail hiring, onboarding & attendance ops.", keywords: ["hr", "human resources", "recruiter", "talent", "onboarding", "pune", "mumbai"] },
  { name: "Karan Oberoi", city: "Delhi", role: "Salon Operations Manager", category: "Salon Operations", snippet: "Multi-Unit Salon Manager · Delhi · 7 yrs P&L, staff rostering, inventory & luxury client service.", keywords: ["operations", "salon", "manager", "delhi", "ops", "team"] },
  { name: "Pooja Chawla", city: "Mumbai", role: "Senior Hair & Beauty Consultant", category: "Sales & Consultations", snippet: "Senior Beauty & Hair Consultant · Bandra, Mumbai · 4 yrs high-ticket consultations & client follow-ups.", keywords: ["consultant", "sales", "hair", "beauty", "mumbai", "bandra"] },
  { name: "Ritesh Agarwal", city: "Mumbai", role: "Accounts & Finance Executive", category: "Finance & Accounts", snippet: "Senior Accounts Executive · Mumbai · 5 yrs GST, Tally, payroll reconciliation & vendor payouts.", keywords: ["finance", "accounts", "gst", "payroll", "mumbai", "tally"] },
  { name: "Farhan Shaikh", city: "Hyderabad", role: "Hair System Technician", category: "Hair Specialists & Stylists", snippet: "Senior Hair System & Bonding Technician · Hyderabad · 5 yrs custom hair units & client servicing.", keywords: ["hair", "technician", "stylist", "hyderabad", "specialist"] },
  { name: "Divya Menon", city: "Mumbai", role: "Front Desk Coordinator", category: "Front Desk & Guest Experience", snippet: "Front Desk & Appointment Coordinator · Mumbai · 2.5 yrs luxury wellness reception & billing.", keywords: ["front desk", "coordinator", "reception", "mumbai", "guest"] },
  { name: "Nikhil Bansal", city: "Delhi", role: "Consultative Sales Executive", category: "Sales & Consultations", snippet: "Consultative Sales Executive · South Delhi · 3 yrs medical aesthetics & walk-in conversion.", keywords: ["sales", "consultant", "delhi", "aesthetics", "conversion"] },
];

export function listHunterCandidates(): HunterCandidate[] {
  return [...getCandidatesRef()].sort((a, b) => b.score - a.score);
}

export function upsertLocalCandidates(incoming: HunterCandidate[]): number {
  const store = getCandidatesRef();
  const existingLinks = new Set(store.map((c) => c.profileLink.toLowerCase()).filter(Boolean));
  let added = 0;
  for (const cand of incoming) {
    const key = cand.profileLink.toLowerCase();
    if (key && existingLinks.has(key)) continue;
    if (key) existingLinks.add(key);
    store.unshift(cand);
    added++;
  }
  return added;
}

export function runLocalHunt(params: {
  jobDescription: string;
  targetProfiles: number;
  preferredCountry?: string;
  city?: string;
  requisitionId?: string;
}): HuntRunResult {
  const jd = (params.jobDescription || "").trim();
  const city = (params.city || "").trim();
  const country = (params.preferredCountry || "India").trim();
  const target = Math.min(Math.max(Number(params.targetProfiles) || 10, 1), 100);

  const jdLower = jd.toLowerCase();
  const cityLower = city.toLowerCase();
  const jdTokens = jdLower.split(/[^a-z0-9]+/).filter((w) => w.length > 2);

  const coreTitle = jd.split(/[\n—\-,.:]/)[0].trim().slice(0, 45) || "Specialist";
  const site = country.toLowerCase().includes("india") ? "site:in.linkedin.com/in" : "site:linkedin.com/in";
  const query = `"${coreTitle}" ${city ? city + " " : ""}${site}`.trim();
  const maxPages = Math.ceil(target / 10);

  const scoredPool = LOCAL_TALENT_POOL.map((item) => {
    let score = 5;
    const matched: string[] = [];

    for (const kw of item.keywords) {
      if (jdLower.includes(kw) || jdTokens.some((t) => kw.includes(t) || t.includes(kw))) {
        score += 1;
        matched.push(kw);
      }
    }
    if (cityLower && item.city.toLowerCase().includes(cityLower)) {
      score += 2;
      matched.push(item.city);
    }

    const clampedScore = Math.min(10, Math.max(3, score));
    const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const uniqueMatched = [...new Set(matched)].slice(0, 3);

    return {
      id: `HNT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: item.name,
      profileLink: `https://in.linkedin.com/in/${slug}`,
      email: "",
      phone: "",
      snippet: item.snippet,
      status: "" as HunterStatus,
      notes: "",
      score: clampedScore,
      justification:
        uniqueMatched.length > 0
          ? `Matched ${uniqueMatched.join(", ")} in ${item.city} for ${item.role}.`
          : `Transferable background in ${item.category} (${item.city}).`,
      category: item.category,
      dateAdded: todayStr(),
      source: "AI Hunt" as const,
      requisitionId: params.requisitionId,
    };
  })
    .sort((a, b) => b.score - a.score)
    .slice(0, target);

  const store = getCandidatesRef();
  const existingLinks = new Set(store.map((c) => c.profileLink.toLowerCase()));
  let newAdded = 0;

  for (const cand of scoredPool) {
    if (!existingLinks.has(cand.profileLink.toLowerCase())) {
      store.unshift(cand);
      existingLinks.add(cand.profileLink.toLowerCase());
      newAdded++;
    }
  }

  return {
    query,
    maxPages,
    totalFound: scoredPool.length,
    newAdded,
    candidates: scoredPool,
  };
}

export function scoreCandidateAgainstJd(
  jdText: string,
  candidateText: string,
  targetCity?: string
): { score: number; justification: string; category: string } {
  const jdLower = (jdText || "").toLowerCase();
  const candLower = (candidateText || "").toLowerCase();
  const jdTokens = [...new Set(jdLower.split(/[^a-z0-9]+/).filter((w) => w.length > 3))];
  const stopWords = new Set(["with", "from", "that", "this", "have", "will", "your", "team", "role", "years", "year", "looking", "about", "candidate"]);
  const meaningfulTokens = jdTokens.filter((w) => !stopWords.has(w));

  const matched = meaningfulTokens.filter((t) => candLower.includes(t));
  let score = 5 + Math.min(4, matched.length);
  if (targetCity && candLower.includes(targetCity.toLowerCase())) {
    score += 1;
  }
  const clampedScore = Math.min(10, Math.max(4, score));

  let category = "General";
  if (candLower.includes("sales") || candLower.includes("consult")) category = "Sales & Consultations";
  else if (candLower.includes("tricholog") || candLower.includes("clinic") || candLower.includes("doctor")) category = "Trichology & Clinical";
  else if (candLower.includes("stylist") || candLower.includes("hair") || candLower.includes("patch")) category = "Hair Specialists & Stylists";
  else if (candLower.includes("crm") || candLower.includes("front desk") || candLower.includes("reception")) category = "Front Desk & Guest Experience";
  else if (candLower.includes("hr") || candLower.includes("recruit")) category = "Human Resources";
  else if (candLower.includes("market") || candLower.includes("social") || candLower.includes("reel")) category = "Digital Marketing & Creatives";

  const topMatches = matched.slice(0, 3);
  const justification =
    topMatches.length > 0
      ? `Matched ${topMatches.join(", ")} against role requirements (${clampedScore}/10).`
      : `Profile reviewed against JD; transferable ${category} background.`;

  return { score: clampedScore, justification, category };
}

export function updateHunterCandidate(
  id: string,
  updates: Partial<
    Pick<
      HunterCandidate,
      "status" | "notes" | "email" | "phone" | "fmsCandidateId" | "score" | "justification" | "resumeLink" | "resumeFileName" | "resumeText"
    >
  >
): HunterCandidate | null {
  const store = getCandidatesRef();
  const idx = store.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  store[idx] = { ...store[idx], ...updates };
  return store[idx];
}

export function addManualHunterCandidate(input: {
  name: string;
  phone?: string;
  email?: string;
  profileLink?: string;
  experience?: string;
  skills?: string;
  location?: string;
  requisitionId?: string;
  jdContext?: string;
  resumeLink?: string;
  resumeFileName?: string;
  resumeText?: string;
}): HunterCandidate {
  const candSummary = [
    input.skills,
    input.experience,
    input.location,
    input.resumeText ? input.resumeText.slice(0, 2000) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const scored = scoreCandidateAgainstJd(
    input.jdContext || "Consultative sales clinic hair aesthetics customer experience",
    candSummary || input.name,
    input.location
  );

  const candidate: HunterCandidate = {
    id: `HNT-M-${Date.now().toString().slice(-6)}`,
    name: input.name.trim(),
    profileLink: (input.profileLink || "").trim(),
    email: (input.email || "").trim().toLowerCase(),
    phone: (input.phone || "").trim(),
    snippet:
      [input.skills, input.experience, input.location].filter(Boolean).join(" · ") ||
      "Manually added candidate",
    status: "",
    notes: "",
    score: scored.score,
    justification: scored.justification,
    category: scored.category,
    dateAdded: todayStr(),
    source: "Manual",
    requisitionId: input.requisitionId,
    resumeLink: (input.resumeLink || "").trim() || undefined,
    resumeFileName: input.resumeFileName,
    resumeText: input.resumeText,
  };

  getCandidatesRef().unshift(candidate);
  return candidate;
}

// ──────────────────────────────────────────────────────────
// LOCAL JOB POSTS & APPLICATIONS
// ──────────────────────────────────────────────────────────

export function listJobPosts(): LocalJobPost[] {
  return [...getJobPostsRef()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getJobPostById(jobId: string): LocalJobPost | null {
  return getJobPostsRef().find((j) => j.jobId === jobId) || null;
}

export function createLocalJobPost(input: {
  jobTitle: string;
  experience?: string;
  location?: string;
  jobDescription: string;
  submittedBy?: string;
}): { created: boolean; duplicate: boolean; message: string; job: LocalJobPost } {
  const title = input.jobTitle.trim();
  const exp = (input.experience || "").trim();
  const loc = (input.location || "").trim();
  const jd = input.jobDescription.trim();

  const posts = getJobPostsRef();
  const existing = posts.find(
    (p) =>
      p.jobTitle.toLowerCase() === title.toLowerCase() &&
      p.experience.toLowerCase() === exp.toLowerCase() &&
      p.jobDescription.slice(0, 80).toLowerCase() === jd.slice(0, 80).toLowerCase()
  );

  if (existing) {
    return {
      created: false,
      duplicate: true,
      message: `${existing.jobTitle} already exists locally. No duplicate was created.`,
      job: existing,
    };
  }

  const jobId = `JOB-${Date.now().toString().slice(-6)}`;
  const newPost: LocalJobPost = {
    jobId,
    createdAt: new Date().toISOString(),
    jobTitle: title,
    location: loc || "Mumbai, India",
    experience: exp,
    jobDescription: jd,
    applicationFormLink: `/apply/${jobId}`,
    applicationLinkClicks: 0,
    applicationsCount: 0,
    submittedBy: input.submittedBy || "HR Team",
    status: "Not Posted",
    applicants: [],
  };

  posts.unshift(newPost);
  return {
    created: true,
    duplicate: false,
    message: `${title} created locally.`,
    job: newPost,
  };
}

export function updateLocalJobPost(
  jobId: string,
  updates: Partial<Pick<LocalJobPost, "jobTitle" | "location" | "experience" | "jobDescription">>
): LocalJobPost | null {
  const posts = getJobPostsRef();
  const idx = posts.findIndex((p) => p.jobId === jobId);
  if (idx === -1) return null;
  posts[idx] = { ...posts[idx], ...updates };
  return posts[idx];
}

export function deleteLocalJobPost(jobId: string): boolean {
  const posts = getJobPostsRef();
  const idx = posts.findIndex((p) => p.jobId === jobId);
  if (idx === -1) return false;
  posts.splice(idx, 1);
  return true;
}

export function recordJobClick(jobId: string): LocalJobPost | null {
  const job = getJobPostById(jobId);
  if (!job) return null;
  job.applicationLinkClicks += 1;
  if (job.applicationsCount === 0) job.status = "Posted";
  return job;
}

export function submitLocalJobApplication(input: {
  jobId: string;
  name: string;
  email: string;
  phone: string;
  linkedinUrl?: string;
  location?: string;
  company?: string;
  currentTitle?: string;
  experience?: string;
  resumeLink?: string;
  resumeText?: string;
  resumeFileName?: string;
}): { updated: boolean; applicant: JobApplicant; job: LocalJobPost; hunterCandidateId: string } {
  const job = getJobPostById(input.jobId);
  if (!job) throw new Error("Job Post not found.");

  const linkedin = (input.linkedinUrl || "").trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const now = new Date().toISOString();

  const existingIdx = job.applicants.findIndex(
    (a) =>
      (linkedin && (a.linkedinUrl || "").toLowerCase() === linkedin.toLowerCase()) ||
      (a.email || "").toLowerCase() === email ||
      a.phone === phone
  );

  const applicant: JobApplicant = {
    applicationId:
      existingIdx !== -1 ? job.applicants[existingIdx].applicationId : `APP-${Date.now().toString().slice(-6)}`,
    jobId: job.jobId,
    name: input.name.trim(),
    email,
    phone,
    linkedinUrl: linkedin,
    location: (input.location || "").trim(),
    company: (input.company || "").trim(),
    currentTitle: (input.currentTitle || "").trim(),
    experience: (input.experience || "").trim(),
    resumeLink: (input.resumeLink || "").trim(),
    appliedAt: now,
    status: "New",
  };

  if (existingIdx !== -1) {
    job.applicants[existingIdx] = applicant;
  } else {
    job.applicants.unshift(applicant);
  }
  job.applicationsCount = job.applicants.length;
  job.status = "Receiving Applications";

  // Sync & deduplicate into Hunter ATS store
  const store = getCandidatesRef();
  const matchIdx = store.findIndex(
    (c) =>
      (linkedin && (c.profileLink || "").toLowerCase() === linkedin.toLowerCase()) ||
      (email && (c.email || "").toLowerCase() === email) ||
      (phone && c.phone === phone)
  );

  const snippet = `Applied for ${job.jobTitle}${applicant.currentTitle ? ` · ${applicant.currentTitle}` : ""}${applicant.company ? ` at ${applicant.company}` : ""}${applicant.experience ? ` · ${applicant.experience}` : ""}${input.resumeFileName ? ` · Resume: ${input.resumeFileName}` : ""}`;
  const candidateText = [
    applicant.currentTitle,
    applicant.company,
    applicant.experience,
    applicant.location,
    input.resumeText ? input.resumeText.slice(0, 3000) : "",
    job.jobTitle,
  ]
    .filter(Boolean)
    .join(" ");
  const scored = scoreCandidateAgainstJd(
    `${job.jobTitle} ${job.jobDescription}`,
    candidateText,
    job.location
  );

  let hunterCandidateId = "";
  if (matchIdx !== -1) {
    hunterCandidateId = store[matchIdx].id;
    store[matchIdx] = {
      ...store[matchIdx],
      name: applicant.name,
      email: applicant.email,
      phone: applicant.phone,
      profileLink: linkedin || store[matchIdx].profileLink,
      score: scored.score,
      justification: `${scored.justification} (Updated via ${job.jobTitle} application)`,
      snippet: `${store[matchIdx].snippet}\n[Direct Application: ${job.jobTitle}]`,
      resumeLink: applicant.resumeLink || store[matchIdx].resumeLink,
      resumeFileName: input.resumeFileName || store[matchIdx].resumeFileName,
      resumeText: input.resumeText || store[matchIdx].resumeText,
    };
  } else {
    hunterCandidateId = `HNT-${Date.now().toString().slice(-6)}`;
    store.unshift({
      id: hunterCandidateId,
      name: applicant.name,
      profileLink: linkedin,
      email: applicant.email,
      phone: applicant.phone,
      snippet,
      status: "",
      notes: "",
      score: scored.score,
      justification: scored.justification,
      category: scored.category || "Direct Applicant",
      dateAdded: todayStr(),
      source: "Job Post",
      resumeLink: applicant.resumeLink || undefined,
      resumeFileName: input.resumeFileName,
      resumeText: input.resumeText,
    });
  }

  return { updated: existingIdx !== -1, applicant, job, hunterCandidateId };
}

// ──────────────────────────────────────────────────────────
// LOCAL J.A.R.V.I.S. COPILOT (OFFLINE)
// ──────────────────────────────────────────────────────────

export function runLocalJarvisChat(message: string): string {
  const q = message.toLowerCase();
  const all = listHunterCandidates().filter((c) => c.status !== "Dismissed");
  const posts = listJobPosts();

  if (q.includes("top") || q.includes("best") || q.includes("shortlist") || q.includes("recommend")) {
    const top = all.slice(0, 3);
    if (!top.length) return "Your local Hunter ATS is currently empty. Run an AI Hunt first to score candidates.";
    return (
      `Here are the top ${top.length} candidates in your local ATS right now:\n\n` +
      top
        .map(
          (c, i) =>
            `${i + 1}. **${c.name}** — **${c.score}/10** (${c.category})\n   • ${c.justification}\n   • Current Status: ${c.status || "New"}`
        )
        .join("\n\n") +
      `\n\nRecommendation: Click **"Shortlist to Pipeline"** on any of these to move them into Pipeline FMS.`
    );
  }

  if (q.includes("outreach") || q.includes("message") || q.includes("whatsapp") || q.includes("invite")) {
    const top = all[0];
    const name = top ? top.name.split(" ")[0] : "there";
    return (
      `Here is a concise, high-response outreach message you can send to **${top ? top.name : "your candidate"}**:\n\n` +
      `"Hi ${name}, I'm reaching out from the HR team at American Hairline (AHL). Your background in ${top ? top.category : "aesthetics & client consultation"} stood out to us for an opening we're hiring for. Would you be open to a quick 10-minute intro call this week?"`
    );
  }

  if (q.includes("interview") || q.includes("question")) {
    return (
      `Suggested **15-minute Screening Questions** for AHL / ALC roles:\n` +
      `1. Walk me through a high-trust client consultation you handled from first inquiry to closing.\n` +
      `2. How do you handle hesitant clients or follow-ups without sounding pushy?\n` +
      `3. What monthly targets or retention metrics were you measured on in your last role?\n` +
      `4. What is your current notice period and expected compensation?`
    );
  }

  if (q.includes("job") || q.includes("post") || q.includes("applicant")) {
    return (
      `You currently have **${posts.length}** local Job Post(s) and **${all.length}** active candidate(s) in the Hunter ATS.\n` +
      posts
        .map((p) => `• **${p.jobTitle}** (${p.location}) — ${p.applicationLinkClicks} clicks, ${p.applicationsCount} applicant(s) [${p.status}]`)
        .join("\n")
    );
  }

  return (
    `J.A.R.V.I.S. (Local Mode) is tracking **${all.length} candidates** across **${posts.length} job post(s)**.\n\n` +
    `Try asking me:\n` +
    `• "Who are the top candidates to shortlist?"\n` +
    `• "Draft a WhatsApp outreach message"\n` +
    `• "Give me screening interview questions"\n` +
    `• Or paste a full resume/LinkedIn profile in the **Deep-Dive Analyzer** above.`
  );
}

export function runLocalJarvisAnalyze(profileText: string): string {
  const text = profileText.trim();
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).length;

  const strengths: string[] = [];
  if (lower.includes("sales") || lower.includes("consult")) strengths.push("Consultative sales & client conversion");
  if (lower.includes("clinic") || lower.includes("hair") || lower.includes("salon") || lower.includes("skin"))
    strengths.push("Direct clinic / hair / aesthetics domain familiarity");
  if (lower.includes("crm") || lower.includes("whatsapp") || lower.includes("retention"))
    strengths.push("CRM & repeat client follow-up discipline");
  if (strengths.length === 0) strengths.push("General operational / customer-facing experience");

  const checks: string[] = [];
  if (!/\d+\s*(year|yr)/i.test(text)) checks.push("Clarify exact years of relevant experience");
  if (!lower.includes("mumbai") && !lower.includes("delhi") && !lower.includes("bengaluru"))
    checks.push("Confirm current city & commute/relocation readiness");
  checks.push("Verify notice period & current vs. expected CTC");

  return (
    `**Local Deep-Dive Profile Analysis** (${words} words analyzed)\n\n` +
    `**Key Strengths:**\n${strengths.map((s) => `• ${s}`).join("\n")}\n\n` +
    `**Screening Checkpoints:**\n${checks.map((c) => `• ${c}`).join("\n")}\n\n` +
    `**Next Step:** If this aligns with your open Requisition, add them to **Pipeline FMS** and send the Qualifying Test.`
  );
}
