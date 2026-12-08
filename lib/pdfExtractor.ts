import { extractFromUploadedNotice } from "./documentExtractor";

export async function extractTextFromUploadedFile(
  file: File
): Promise<{ text: string; warning?: string }> {
  const res = await extractFromUploadedNotice(file);
  return { text: res.text, warning: res.warning };
}
