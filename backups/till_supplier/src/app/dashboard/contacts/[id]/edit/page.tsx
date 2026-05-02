/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { EditContactForm } from "@/components/contacts/edit-contact-form"

export default async function EditContactPage({ params }: { params: { id: string } }) {
  const [contact, clients] = await Promise.all([
    (prisma as any).contact.findUnique({
      where: { id: params.id },
      include: { client: { select: { id: true, name: true } } }
    }),
    prisma.client.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } })
  ])

  if (!contact) notFound()

  return (
    <div className="max-w-3xl mx-auto py-10 space-y-8">
      <Link href="/dashboard/contacts">
        <Button variant="ghost" className="gap-2 text-slate-400 hover:text-[#17686F] font-bold text-xs uppercase tracking-widest px-0">
          <ArrowLeft className="h-4 w-4" /> Back to Contacts
        </Button>
      </Link>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-[#17686F] to-emerald-400" />
        <div className="p-10">
          <div className="mb-8">
            <h1 className="text-2xl font-black text-[#1D3534] tracking-tight">Edit Contact</h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#17686F]/60 mt-1">Updating: {contact.name}</p>
          </div>
          <EditContactForm contact={contact} clients={clients} />
        </div>
      </div>
    </div>
  )
}
