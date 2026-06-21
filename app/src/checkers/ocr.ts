/**
 * OCR checker — extracts text from a screenshot via OCR.space (primary).
 *
 * Takes a base64 data URL (e.g. "data:image/png;base64,...") and returns the
 * extracted text. Google Cloud Vision is the planned fallback (Phase 3+), not
 * wired yet. Errors are surfaced to the caller, which decides how to proceed.
 */
const OCRSPACE_URL = "https://api.ocr.space/parse/image";

export interface OcrResult {
  text: string;
}

export async function extractTextFromImage(dataUrl: string): Promise<OcrResult> {
  const apiKey = process.env.OCRSPACE_API_KEY;
  if (!apiKey) throw new Error("OCRSPACE_API_KEY is not set.");
  if (!dataUrl.startsWith("data:")) {
    throw new Error("extractTextFromImage expects a base64 data URL (data:image/...).");
  }

  const form = new URLSearchParams();
  form.set("apikey", apiKey);
  form.set("base64Image", dataUrl);
  form.set("language", "eng");
  form.set("isOverlayRequired", "false");
  form.set("OCREngine", "2"); // engine 2 handles screenshots / mixed fonts better
  form.set("scale", "true");

  const res = await fetch(OCRSPACE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`OCR.space ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = (await res.json()) as {
    IsErroredOnProcessing?: boolean;
    ErrorMessage?: string | string[];
    ParsedResults?: { ParsedText?: string }[];
  };

  if (data.IsErroredOnProcessing) {
    const msg = Array.isArray(data.ErrorMessage)
      ? data.ErrorMessage.join("; ")
      : data.ErrorMessage ?? "unknown OCR error";
    throw new Error(`OCR.space processing error: ${msg}`);
  }

  const text = (data.ParsedResults ?? [])
    .map((r) => r.ParsedText ?? "")
    .join("\n")
    .trim();

  return { text };
}
