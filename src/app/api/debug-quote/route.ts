import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "105";
  
  const quote = await prisma.quotation.findFirst({
    where: { quotationNumber: { contains: q } },
    select: { id: true, quotationNumber: true, clientPurchaseOrder: true, status: true, clientResponse: true }
  });
  
  return NextResponse.json({ quote });
}
