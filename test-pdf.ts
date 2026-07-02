import React from 'react';
import { GET } from './src/app/dashboard/invoices/[id]/pdf/route';
import { PrismaClient } from '@prisma/client';

async function test() {
  const prisma = new PrismaClient();
  const invoice = await prisma.invoice.findFirst();
  if (!invoice) {
    console.log("No invoices found");
    return;
  }
  console.log("Testing invoice:", invoice.id);
  
  const req = new Request(`http://localhost:3000/api/invoices/${invoice.id}/pdf`);
  const res = await GET(req, { params: { id: invoice.id } });
  
  if (res.status !== 200) {
    const body = await res.text();
    console.log("STATUS:", res.status);
    console.log("ERROR BODY:", body);
  } else {
    const buffer = await res.arrayBuffer();
    console.log("SUCCESS, generated PDF bytes:", buffer.byteLength);
  }
  process.exit(0);
}

test().catch((e) => {
  console.error("Uncaught exception:", e);
  process.exit(1);
});
