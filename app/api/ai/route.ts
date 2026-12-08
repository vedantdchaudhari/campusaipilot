import { NextRequest, NextResponse } from "next/server";
import {
  extractRulesFromImageDataUrl,
  getConfiguredProvider,
  isVisionCapable,
  runServerAudit,
} from "@/lib/aiEngine";

interface AiRouteBody {
  action?: "audit" | "extract-image";
  officialRules?: string;
  currentStatus?: string;
  title?: string;
  forceDeterministic?: boolean;
  imageDataUrl?: string;
}

export async function GET() {
  const provider = getConfiguredProvider();
  return NextResponse.json({
    aiAvailable: provider !== null,
    provider,
    visionCapable: isVisionCapable(provider),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AiRouteBody;

    if (body.action === "extract-image") {
      if (!body.imageDataUrl) {
        return NextResponse.json(
          { error: "imageDataUrl is required." },
          { status: 400 }
        );
      }
      const extraction = await extractRulesFromImageDataUrl(body.imageDataUrl);
      return NextResponse.json(extraction);
    }

    const officialRules =
      typeof body.officialRules === "string" ? body.officialRules.trim() : "";
    const currentStatus =
      typeof body.currentStatus === "string" ? body.currentStatus.trim() : "";
    const title = typeof body.title === "string" ? body.title.trim() : undefined;
    const forceDeterministic = Boolean(body.forceDeterministic);

    if (!officialRules) {
      return NextResponse.json(
        { error: "Official Rules / Notice Text is required." },
        { status: 400 }
      );
    }

    const result = await runServerAudit({
      officialRules,
      currentStatus,
      title,
      forceDeterministic,
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
