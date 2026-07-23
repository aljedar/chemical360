import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const itemId = params.id;

    // Fetch procurement history
    const purchases = await prisma.purchaseOrderItem.findMany({
      where: { itemMasterId: itemId },
      include: {
        purchaseOrder: {
          include: {
            supplier: true,
          },
        },
      },
      orderBy: { purchaseOrder: { createdAt: 'desc' } },
    });

    // Fetch sales history
    const sales = await prisma.jobOrderItem.findMany({
      where: { itemMasterId: itemId },
      include: {
        jobOrder: {
          include: {
            client: true,
          },
        },
      },
      orderBy: { jobOrder: { startDate: 'desc' } },
    });

    return NextResponse.json({ purchases, sales });
  } catch (error) {
    console.error('Error fetching item history:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
