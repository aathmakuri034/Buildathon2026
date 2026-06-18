import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { classifyMessage } from "@/lib/classify.functions";

const BodySchema = z.object({
  sender: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(2000),
  receivedAt: z.string().optional(),
  useAi: z.boolean().optional(),
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

/**
 * Public classification endpoint shared by the web demo and the iOS app /
 * SMS filter extension. No PII is stored; the result is returned inline.
 */
export const Route = createFileRoute("/api/public/classify")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      POST: async ({ request }) => {
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return Response.json({ error: "Invalid JSON body" }, { status: 400, headers: cors });
        }
        const parsed = BodySchema.safeParse(json);
        if (!parsed.success) {
          return Response.json(
            { error: "Validation failed", details: parsed.error.flatten() },
            { status: 400, headers: cors },
          );
        }
        try {
          const result = await classifyMessage({ useAi: true, ...parsed.data });
          return Response.json(result, { headers: cors });
        } catch (err) {
          console.error("[api/public/classify] error:", err);
          return Response.json({ error: "Classification failed" }, { status: 500, headers: cors });
        }
      },
    },
  },
});
