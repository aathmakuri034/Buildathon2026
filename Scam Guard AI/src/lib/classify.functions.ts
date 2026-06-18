import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { classifyWithRules, mergeWithAi } from "./scoring/aggregate";
import type { ClassifyResult, RiskCategory } from "./scoring/types";

const CATEGORIES: RiskCategory[] = [
  "legitimate", "promotion", "spam", "smishing",
  "phishing", "impersonation", "financial_scam", "prize_scam",
];

const InputSchema = z.object({
  sender: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(2000),
  receivedAt: z.string().optional(),
  useAi: z.boolean().optional().default(true),
});

export type ClassifyInput = z.infer<typeof InputSchema>;

const SYSTEM_PROMPT = `You are an SMS scam-detection analyst. Assess a single text message for scam/phishing/smishing risk.
Consider: suspicious or shortened/lookalike links, urgency and pressure, brand impersonation, requests for money/credentials/OTP/gift cards, prize bait, sender anomalies, and unicode/text obfuscation.
A bare one-time passcode with NO link and NO call-to-action is usually legitimate.
Return a riskScore 0-100 (0=safe, 100=definitely malicious), the best-fitting category, and a one-sentence rationale.`;

async function runAi(input: ClassifyInput): Promise<{ riskScore: number; category: RiskCategory; rationale: string } | null> {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) return null;
  try {
    const { generateText } = await import("ai");
    const { createLovableAiGatewayProvider } = await import("./ai-gateway.server");
    const gateway = createLovableAiGatewayProvider(key);

    const { text } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      system: SYSTEM_PROMPT,
      prompt:
        `Sender: ${input.sender}\nMessage: ${input.body}\n\n` +
        `Respond with ONLY a JSON object (no markdown, no code fences) of the form ` +
        `{"riskScore": <0-100 integer>, "category": <one of ${CATEGORIES.join("|")}>, "rationale": "<one sentence>"}.`,
    });

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = z
      .object({
        riskScore: z.coerce.number(),
        category: z.string(),
        rationale: z.string(),
      })
      .safeParse(JSON.parse(jsonMatch[0]));
    if (!parsed.success) return null;

    const category = (CATEGORIES.includes(parsed.data.category as RiskCategory)
      ? parsed.data.category
      : "spam") as RiskCategory;
    return {
      riskScore: Math.max(0, Math.min(100, Math.round(parsed.data.riskScore))),
      category,
      rationale: parsed.data.rationale,
    };
  } catch (err) {
    // Gateway/credit/rate-limit errors fall back to rules-only.
    console.error("[classify] AI layer failed, using rules only:", err);
    return null;
  }
}


/** Core classification used by both the server function and the public API route. */
export async function classifyMessage(input: ClassifyInput): Promise<ClassifyResult> {
  const rules = classifyWithRules(input);
  if (!input.useAi) return rules;
  const ai = await runAi(input);
  return mergeWithAi(rules, ai);
}

export const classifySms = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data }) => classifyMessage(data));
