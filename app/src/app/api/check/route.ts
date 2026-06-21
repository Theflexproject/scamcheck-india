/**
 * Check Engine entrypoint (orchestrator).
 *
 * Phase 3 pipeline:
 *   input (text | link | screenshot)
 *     -> [screenshot] OCR.space -> text
 *     -> AI analysis (provider-agnostic) -> Evidence[]
 *     -> Verdict Engine -> { verdict, reasons, disclaimers }
 *
 * Link/domain checks (Phase 4) and India verification (Phase 5) plug in here
 * later as additional evidence sources before the engine runs.
 */
import { analyzeText } from "@/checkers/ai";
import { extractTextFromImage } from "@/checkers/ocr";
import { runLinkChecksForInput } from "@/checkers/link";
import { decideVerdict } from "@/verdict/engine";
import type { InputType } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface CheckRequest {
  type?: InputType;
  text?: string;
  url?: string;
  /** base64 data URL for screenshots. */
  imageBase64?: string;
}

export async function POST(request: Request) {
  let body: CheckRequest;
  try {
    body = (await request.json()) as CheckRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const type: InputType = body.type ?? (body.imageBase64 ? "screenshot" : body.url ? "link" : "text");

  try {
    // 1) Resolve the text to analyze.
    let analyzedText = "";
    let extractedText: string | undefined;

    if (type === "screenshot") {
      if (!body.imageBase64) {
        return Response.json({ error: "imageBase64 is required for screenshots." }, { status: 400 });
      }
      const ocr = await extractTextFromImage(body.imageBase64);
      extractedText = ocr.text;
      analyzedText = ocr.text;
    } else {
      analyzedText = (body.text ?? body.url ?? "").trim();
    }

    if (!analyzedText) {
      // Nothing to analyze -> engine abstains rather than guessing.
      const result = decideVerdict([]);
      return Response.json({
        ...result,
        meta: { inputType: type, extractedText, note: "No text could be extracted from the input." },
      });
    }

    // 2) Run checkers in parallel. AI (text scam-taxonomy) + link/domain checks.
    //    Each is independently fault-tolerant: a failure in one must not sink
    //    the other (allSettled), so we still produce the best verdict we can.
    const [aiSettled, linkSettled] = await Promise.allSettled([
      analyzeText(analyzedText),
      runLinkChecksForInput(analyzedText, type === "link" ? body.url : undefined),
    ]);

    const aiEvidence = aiSettled.status === "fulfilled" ? aiSettled.value : [];
    const link = linkSettled.status === "fulfilled" ? linkSettled.value : null;
    const linkEvidence = link?.evidence ?? [];

    // If BOTH checkers failed outright, surface an error rather than a hollow verdict.
    if (aiSettled.status === "rejected" && linkSettled.status === "rejected") {
      const reason = aiSettled.reason instanceof Error ? aiSettled.reason.message : "analysis failed";
      return Response.json({ error: `Check failed: ${reason}` }, { status: 502 });
    }

    // 3) Verdict Engine decides on the combined evidence.
    const result = decideVerdict([...aiEvidence, ...linkEvidence]);

    return Response.json({
      ...result,
      meta: {
        inputType: type,
        extractedText,
        urlsChecked: link?.urlsChecked ?? [],
        linkProvidersRun: link?.providersRun ?? [],
        linkProvidersSkipped: link?.providersSkipped ?? [],
        aiAnalysisFailed: aiSettled.status === "rejected" || undefined,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error.";
    return Response.json({ error: `Check failed: ${message}` }, { status: 502 });
  }
}
