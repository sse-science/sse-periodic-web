import { NextResponse } from "next/server";
import { getElementByIdentifier } from "@/lib/elements-store";
import { findMnemonicsForElement } from "@/lib/mnemonics-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const element = await getElementByIdentifier(id);
  if (!element) {
    return NextResponse.json(
      { error: `Element "${id}" not found.` },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }
  const mnemonics = await findMnemonicsForElement(element.z);
  return NextResponse.json(
    { element, mnemonics },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
