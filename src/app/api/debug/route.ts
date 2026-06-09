import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  const quote = await prisma.quotation.findFirst({
    where: { quotationNumber: { contains: "105" } }
  });
  return NextResponse.json({ quote });
}
