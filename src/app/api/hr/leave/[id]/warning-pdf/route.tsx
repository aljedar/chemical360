export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { WarningLetterDocument } from "@/components/hr/warning-letter-document"
import { NextResponse } from "next/server"
import fs from 'fs'
import path from 'path'
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    if (!sessionAuth) {
      return new NextResponse(JSON.stringify({ error: "Unauthorized" }), { 
        status: 401,
        headers: { "Content-Type": "application/json" }
      })
    }

    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id: params.id },
      include: {
        employee: true
      }
    })

    if (!leaveRequest) {
      return new NextResponse(JSON.stringify({ error: "Disciplinary leave record not found" }), { 
        status: 404,
        headers: { "Content-Type": "application/json" }
      })
    }

    const getBase64Image = (filePath: string) => {
      try {
        if (!fs.existsSync(filePath)) return '';
        const bitmap = fs.readFileSync(filePath);
        const ext = path.extname(filePath).slice(1);
        const base64 = Buffer.from(bitmap).toString('base64');
        return `data:image/${ext};base64,${base64}`;
      } catch (e) {
        console.error(`Failed to load image: ${filePath}`, e);
        return '';
      }
    };

    const footerPath = path.join(process.cwd(), 'src', 'assets', 'leave-footer.png');
    const defaultFooterPath = path.join(process.cwd(), 'src', 'assets', 'pdf-footer-clean.png');
    const footerUrl = getBase64Image(fs.existsSync(footerPath) ? footerPath : defaultFooterPath);

    const resolveSignatureImage = (sig: string | null | undefined): string => {
      if (!sig) return '';
      if (sig.startsWith('data:') || sig.startsWith('http://') || sig.startsWith('https://')) {
        return sig;
      }
      const cleanPath = sig.startsWith('/') ? sig.slice(1) : sig;
      const fullPath = path.join(process.cwd(), 'public', cleanPath);
      return getBase64Image(fullPath);
    };

    let processedManagerSignature = resolveSignatureImage(leaveRequest.managerSignature);
    let managerName = leaveRequest.managerName;

    // Safety fallback: Ensure Raphael Constantine's authorized signature is applied
    if (!processedManagerSignature) {
      const defaultSigPath = path.join(process.cwd(), 'public', 'signatures', 'Raphael_Constantine.png');
      processedManagerSignature = getBase64Image(defaultSigPath);
      if (!managerName || managerName === 'jsfhr' || managerName === 'Manager') {
        managerName = 'Raphael Constantine';
      }
    }

    const processedEmployeeSignature = resolveSignatureImage(leaveRequest.employeeSignature)

    const leaveRequestForDoc = {
      ...leaveRequest,
      employeeSignature: processedEmployeeSignature || null,
      managerSignature: processedManagerSignature || null,
      managerName: managerName || leaveRequest.managerName || "Raphael Constantine",
    };

    const buffer = await renderToBuffer(
      <WarningLetterDocument 
        leaveRequest={leaveRequestForDoc} 
        employee={leaveRequest.employee} 
      />
    )
    
    const fileName = `Formal-Warning-${leaveRequest.referenceNumber || leaveRequest.id.substring(0, 8)}.pdf`

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": buffer.length.toString(),
      },
    })
  } catch (error: unknown) {
    console.error("Warning Letter PDF Generation Error:", error)
    return new NextResponse(JSON.stringify({ error: (error as Error).message || "Failed to generate Warning Letter PDF" }), { 
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}
