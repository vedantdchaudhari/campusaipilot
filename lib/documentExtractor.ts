export interface ExtractedDocumentResult {
  kind: "text" | "pdf" | "docx" | "image";
  fileName: string;
  text: string;
  imageDataUrl?: string;
  warning?: string;
}

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

function extractPdfTextOperators(content: string): string[] {
  const chunks: string[] = [];
  const btBlocks = content.match(/BT[\s\S]*?ET/g) ?? [content];

  for (const block of btBlocks) {
    const tjMatches = block.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g);
    for (const m of tjMatches) {
      const decoded = decodePdfLiteralString(m[1]).trim();
      if (decoded) chunks.push(decoded);
    }

    const tjArrayMatches = block.matchAll(/\[([\s\S]*?)\]\s*TJ/g);
    for (const arr of tjArrayMatches) {
      const inner = arr[1].matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g);
      const parts: string[] = [];
      for (const p of inner) {
        parts.push(decodePdfLiteralString(p[1]));
      }
      const joined = parts.join("").trim();
      if (joined) chunks.push(joined);
    }
  }

  return chunks;
}

async function tryInflateBytes(
  bytes: Uint8Array,
  formats: ReadonlyArray<"deflate" | "deflate-raw"> = ["deflate", "deflate-raw"]
): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;
  for (const format of formats) {
    try {
      const ds = new DecompressionStream(format);
      const writer = ds.writable.getWriter();
      const copy = new Uint8Array(bytes.length);
      copy.set(bytes);
      await writer.write(copy);
      await writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(buf);
    } catch {
      // Try next format
    }
  }
  return null;
}

async function extractPdfText(buffer: ArrayBuffer): Promise<{ text: string; warning?: string }> {
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder("latin1").decode(bytes);
  const collected: string[] = [...extractPdfTextOperators(latin1)];

  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  let streamCount = 0;

  while ((match = streamRegex.exec(latin1)) !== null && streamCount < 60) {
    streamCount++;
    const rawStream = match[1];
    const streamBytes = new Uint8Array(rawStream.length);
    for (let i = 0; i < rawStream.length; i++) {
      streamBytes[i] = rawStream.charCodeAt(i) & 0xff;
    }
    const inflatedBytes = await tryInflateBytes(streamBytes);
    if (inflatedBytes) {
      const inflated = new TextDecoder("latin1").decode(inflatedBytes);
      collected.push(...extractPdfTextOperators(inflated));
    }
  }

  const clean = collected.join(" ").replace(/\s+/g, " ").trim();
  if (clean.length < 20) {
    return {
      text: "",
      warning:
        "Could not extract selectable text from this PDF (it may be scanned/image-based or encrypted). Please paste the rules manually or load a sample.",
    };
  }
  return { text: clean };
}

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function parseDocxXml(xmlText: string): string {
  const withBreaks = xmlText
    .replace(/<\/w:p>/g, "\n")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .replace(/<[^>]+>/g, "");
  return decodeXmlEntities(withBreaks)
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractDocxText(buffer: ArrayBuffer): Promise<{ text: string; warning?: string }> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let offset = 0;

  // Walk ZIP local file headers (PK\x03\x04)
  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;

    const flags = view.getUint16(offset + 6, true);
    const compression = view.getUint16(offset + 8, true);
    let compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const fileName = new TextDecoder("utf-8").decode(
      bytes.slice(nameStart, nameStart + nameLen)
    );

    // Handle data descriptor (flag bit 3) if compSize === 0
    if ((flags & 0x08) !== 0 && compSize === 0) {
      let scan = dataStart;
      while (scan + 4 <= bytes.length) {
        if (view.getUint32(scan, true) === 0x04034b50 || view.getUint32(scan, true) === 0x02014b50) {
          break;
        }
        scan++;
      }
      compSize = Math.max(0, scan - dataStart);
    }

    const entryData = bytes.slice(dataStart, dataStart + compSize);
    if (fileName === "word/document.xml") {
      let xmlBytes: Uint8Array | null = null;
      if (compression === 0) {
        xmlBytes = entryData;
      } else if (compression === 8) {
        xmlBytes = await tryInflateBytes(entryData, ["deflate-raw", "deflate"]);
      }

      if (xmlBytes) {
        const xmlStr = new TextDecoder("utf-8").decode(xmlBytes);
        const extracted = parseDocxXml(xmlStr);
        if (extracted.length > 0) {
          return { text: extracted };
        }
      }
    }

    if (compSize === 0 && (flags & 0x08) === 0) {
      // Directory entry with 0 bytes
      offset = dataStart;
    } else {
      offset = dataStart + compSize;
      // Skip optional 12/16-byte data descriptor signature PK\x07\x08
      if (offset + 16 <= bytes.length && view.getUint32(offset, true) === 0x08074b50) {
        offset += 16;
      }
    }
  }

  return {
    text: "",
    warning:
      "Could not extract text from this .docx archive. Please copy and paste the rules manually.",
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

export async function extractFromUploadedNotice(
  file: File
): Promise<ExtractedDocumentResult> {
  const name = file.name.toLowerCase();

  if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) {
    const text = (await file.text()).trim();
    return { kind: "text", fileName: file.name, text };
  }

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const buf = await file.arrayBuffer();
    const { text, warning } = await extractPdfText(buf);
    return { kind: "pdf", fileName: file.name, text, warning };
  }

  if (
    name.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const buf = await file.arrayBuffer();
    const { text, warning } = await extractDocxText(buf);
    return { kind: "docx", fileName: file.name, text, warning };
  }

  if (
    name.endsWith(".jpeg") ||
    name.endsWith(".jpg") ||
    name.endsWith(".png") ||
    name.endsWith(".webp") ||
    file.type.startsWith("image/")
  ) {
    const imageDataUrl = await readFileAsDataUrl(file);
    return {
      kind: "image",
      fileName: file.name,
      text: "",
      imageDataUrl,
    };
  }

  throw new Error(
    "Unsupported file type. Supported formats: .pdf, .docx, .txt, .jpeg, .jpg, .png, .webp."
  );
}
