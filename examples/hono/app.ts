import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

const MODEL_RATES_INR_PER_1M: Record<string, { input: number; output: number; ctxWindow: number }> = {
  "gemini-2.5-flash": { input: 12.5, output: 50.0, ctxWindow: 1_000_000 },
  "llama-3.3-70b": { input: 49.0, output: 66.0, ctxWindow: 128_000 },
  "claude-sonnet-4": { input: 252.0, output: 1260.0, ctxWindow: 200_000 },
};

const QuoteSchema = z.object({
  model: z.enum(["gemini-2.5-flash", "llama-3.3-70b", "claude-sonnet-4"]),
  promptTokens: z.number().int().min(1).max(950_000),
  maxOutputTokens: z.number().int().min(1).max(64_000),
  monthlyRequests: z.number().int().min(1).max(100_000_000).default(50_000),
});

// Chain routes on Hono so TypeScript infers the full RPC schema automatically!
export const app = new Hono()
  .use("*", async (c, next) => {
    const t0 = performance.now();
    await next();
    c.header("x-edge-time-us", Math.round((performance.now() - t0) * 1000).toString());
  })
  .get("/v1/models", (c) => {
    return c.json({ currency: "INR", models: MODEL_RATES_INR_PER_1M });
  })
  .post("/v1/quote", zValidator("json", QuoteSchema), (c) => {
    const body = c.req.valid("json");
    const rate = MODEL_RATES_INR_PER_1M[body.model];
    const totalTokens = body.promptTokens + body.maxOutputTokens;
    const fitsContext = totalTokens <= rate.ctxWindow;

    const singleCallInr =
      (body.promptTokens / 1_000_000) * rate.input +
      (body.maxOutputTokens / 1_000_000) * rate.output;
    const monthlyInr = Number((singleCallInr * body.monthlyRequests).toFixed(2));

    return c.json({
      ok: true as const,
      model: body.model,
      fitsContext,
      monthlyRequests: body.monthlyRequests,
      estimatedMonthlyInr: monthlyInr,
      routingTier: monthlyInr > 25_000 ? "provisioned-throughput" : "pay-as-you-go",
    });
  });

export type AppType = typeof app;
