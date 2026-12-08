import { NextRequest, NextResponse } from "next/server";
import { stripHtml } from "@/lib/hackSearch";

export async function GET(req: NextRequest) {
  const source = req.nextUrl.searchParams.get("source");
  const id = req.nextUrl.searchParams.get("id");

  if (!source || !id) {
    return NextResponse.json({ detailsText: null });
  }

  if (source === "Unstop" && /^\d+$/.test(id)) {
    try {
      const res = await fetch(
        `https://unstop.com/api/public/competition/${id}`,
        {
          headers: { Accept: "application/json" },
          next: { revalidate: 300 },
        }
      );
      if (!res.ok) {
        return NextResponse.json({ detailsText: null });
      }
      const json = (await res.json()) as {
        data?: { competition?: { details?: string | null } };
      };
      const rawDetails = json.data?.competition?.details;
      return NextResponse.json({
        detailsText: rawDetails ? stripHtml(rawDetails) : null,
      });
    } catch {
      return NextResponse.json({ detailsText: null });
    }
  }

  return NextResponse.json({ detailsText: null });
}
