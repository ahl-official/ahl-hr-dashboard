import "server-only";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export function getHunterOpenRouterKey(): string {
  return (
    process.env.OPENROUTER_HUNTER_API_KEY?.trim() ||
    process.env.OPENROUTER_API_KEY?.trim() ||
    ""
  );
}

function getHunterModel(): string {
  return process.env.OPENROUTER_HUNTER_MODEL?.trim() || "google/gemini-2.5-flash";
}

async function callOpenRouter(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  temperature = 0.2
): Promise<string> {
  const apiKey = getHunterOpenRouterKey();
  if (!apiKey) {
    throw new Error("OpenRouter API key is not configured.");
  }

  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: getHunterModel(),
      messages,
      temperature,
      max_tokens: 1500,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`OpenRouter error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const json = await res.json();
  return String(json?.choices?.[0]?.message?.content || "").trim();
}

function parseJsonSafe<T>(raw: string): T {
  const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
  return JSON.parse(cleaned) as T;
}

export async function generateSearchStrategyWithAI(params: {
  jobDescription: string;
  targetProfiles: number;
  preferredCountry?: string;
  city?: string;
}): Promise<{ query: string; maxPages: number }> {
  const prompt = `You are an expert AI sourcing assistant. Generate a JSON response with exactly two keys:
1. "query": The Google search query for LinkedIn.
CRITICAL RULES FOR THE QUERY:
- Keep it extremely short and broad. ONLY use the core Job Title and Location.
- Example of GOOD query: "CRM Executive" Mumbai site:in.linkedin.com/in
- If a country is provided, use its specific LinkedIn subdomain (e.g., site:in.linkedin.com/in for India). Default to site:linkedin.com/in.
2. "maxPages": An integer representing the number of pages to search, calculated as ceil(Target Profiles / 10), capped at 5.
Respond ONLY with valid JSON.

Job Description: ${params.jobDescription}
Target Profiles: ${params.targetProfiles}
Preferred Country: ${params.preferredCountry || "India"}
City: ${params.city || ""}`;

  const raw = await callOpenRouter([{ role: "user", content: prompt }], 0.1);
  const parsed = parseJsonSafe<{ query?: string; maxPages?: number }>(raw);
  return {
    query: String(parsed.query || "").trim(),
    maxPages: Math.min(10, Math.max(1, Number(parsed.maxPages) || Math.ceil(params.targetProfiles / 10))),
  };
}

export async function scoreCandidatesWithAI(
  jobDescription: string,
  candidates: Array<{ Name: string; Snippet: string }>
): Promise<Array<{ Name: string; Score: number; Justification: string; Category: string }>> {
  if (candidates.length === 0) return [];

  const prompt = `You are an expert HR recruiter. Evaluate each candidate's Snippet against the Job Description.
Output a valid JSON array of objects. Each object must have exactly 4 keys:
1. "Name" (exactly as provided)
2. "Score" (Integer 1 to 10)
3. "Justification" (1 concise sentence explaining the score)
4. "Category" (1-to-3 word category, e.g., "Sales & Consultations", "Trichology & Clinical", "Hair Specialists", "Front Desk & CRM", "Digital Marketing", "Operations")
Respond ONLY with the JSON array.

Job Description:
${jobDescription}

Candidates:
${JSON.stringify(candidates)}`;

  const raw = await callOpenRouter([{ role: "user", content: prompt }], 0.2);
  const parsed = parseJsonSafe<Array<{ Name: string; Score: number; Justification: string; Category: string }>>(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export async function chatWithJarvisAI(
  message: string,
  candidatesSummary: string
): Promise<string> {
  return callOpenRouter(
    [
      {
        role: "system",
        content:
          "You are J.A.R.V.I.S., an expert HR & Recruitment Copilot for American Hairline (AHL). Be concise, practical, and helpful for HR: rank candidates fairly against role requirements, draft polite high-converting WhatsApp/LinkedIn outreach, and suggest structured interview questions.\n\nCurrent Candidate Pool:\n" +
          candidatesSummary.slice(0, 6000),
      },
      { role: "user", content: message },
    ],
    0.4
  );
}

export async function analyzeProfileWithJarvisAI(profileText: string): Promise<string> {
  return callOpenRouter(
    [
      {
        role: "system",
        content:
          "You are J.A.R.V.I.S., an HR Recruitment Copilot for American Hairline. Analyze the candidate profile/resume concisely: highlight 1) Key Strengths, 2) Potential Gaps or Red Flags to verify, 3) Recommended Screening Questions, and 4) Overall Fit summary.",
      },
      { role: "user", content: profileText.slice(0, 8000) },
    ],
    0.3
  );
}
