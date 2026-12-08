import test from "node:test";
import assert from "node:assert/strict";
import { extractFromUploadedNotice } from "../lib/documentExtractor.ts";
import { getConfiguredProvider, isVisionCapable } from "../lib/aiEngine.ts";

function buildMinimalUncompressedZip(fileName: string, content: string): Uint8Array {
  const nameBytes = new TextEncoder().encode(fileName);
  const dataBytes = new TextEncoder().encode(content);
  const totalLen = 30 + nameBytes.length + dataBytes.length;
  const buf = new Uint8Array(totalLen);
  const view = new DataView(buf.buffer);

  view.setUint32(0, 0x04034b50, true); // Local file header signature
  view.setUint16(4, 20, true); // Version needed
  view.setUint16(6, 0, true); // Flags
  view.setUint16(8, 0, true); // Compression: 0 (stored)
  view.setUint32(18, dataBytes.length, true); // Compressed size
  view.setUint32(22, dataBytes.length, true); // Uncompressed size
  view.setUint16(26, nameBytes.length, true); // File name length
  view.setUint16(28, 0, true); // Extra field length
  buf.set(nameBytes, 30);
  buf.set(dataBytes, 30 + nameBytes.length);
  return buf;
}

test("extractFromUploadedNotice extracts TXT files accurately", async () => {
  const file = new File(["Max 4 members. Public GitHub repo required."], "rules.txt", {
    type: "text/plain",
  });
  const res = await extractFromUploadedNotice(file);
  assert.equal(res.kind, "text");
  assert.equal(res.text, "Max 4 members. Public GitHub repo required.");
});

test("extractFromUploadedNotice extracts text from uncompressed PDF streams", async () => {
  const pdfContent = `%PDF-1.4
1 0 obj << /Length 55 >> stream
BT (Minimum 75% attendance and Turnitin < 15% required) Tj ET
endstream endobj`;
  const file = new File([pdfContent], "ordinance.pdf", {
    type: "application/pdf",
  });
  const res = await extractFromUploadedNotice(file);
  assert.equal(res.kind, "pdf");
  assert.ok(res.text.includes("Minimum 75% attendance"));
});

test("extractFromUploadedNotice extracts text from DOCX word/document.xml", async () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?><w:document><w:body><w:p><w:r><w:t>CGPA &gt;= 8.0 and 0 active backlogs required.</w:t></w:r></w:p></w:body></w:document>`;
  const zipBytes = buildMinimalUncompressedZip("word/document.xml", xml);
  const copy = new Uint8Array(zipBytes.length);
  copy.set(zipBytes);
  const file = new File([copy.buffer], "circular.docx", {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
  const res = await extractFromUploadedNotice(file);
  assert.equal(res.kind, "docx");
  assert.equal(res.text, "CGPA >= 8.0 and 0 active backlogs required.");
});

test("extractFromUploadedNotice produces preview data URL for JPEG images", async () => {
  // FileReader may not exist in Node global scope; mock minimal FileReader if needed
  const hadFileReader = typeof globalThis.FileReader !== "undefined";
  if (!hadFileReader) {
    (globalThis as Record<string, unknown>).FileReader = class {
      result = "data:image/jpeg;base64,AAAA";
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL() {
        setTimeout(() => this.onload?.(), 0);
      }
    };
  }

  try {
    const imgFile = new File([new Uint8Array([0xff, 0xd8, 0xff])], "notice.jpeg", {
      type: "image/jpeg",
    });
    const res = await extractFromUploadedNotice(imgFile);
    assert.equal(res.kind, "image");
    assert.ok(res.imageDataUrl?.startsWith("data:image/jpeg;base64,"));
  } finally {
    if (!hadFileReader) {
      delete (globalThis as Record<string, unknown>).FileReader;
    }
  }
});

test("AI engine detects keys cleanly and marks vision capability accurately", () => {
  assert.equal(isVisionCapable("gemini"), true);
  assert.equal(isVisionCapable("openai"), true);
  assert.equal(isVisionCapable("groq"), false);
  assert.equal(isVisionCapable(null), false);
  // With no keys configured in test env, getConfiguredProvider returns null
  const current = getConfiguredProvider();
  assert.ok(current === null || typeof current === "string");
});
