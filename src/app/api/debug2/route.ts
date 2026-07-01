import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const entries = await prisma.journalEntry.findMany({
    include: {
      lines: {
        include: { account: true }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 10
  });

  return NextResponse.json(entries);
}
