import { prisma } from "@/lib/prisma"
import { ContactForm } from "@/components/contacts/contact-form"

export default async function NewContactPage() {
  const clients = await prisma.client.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" }
  })

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-4">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold text-[#1D3534] tracking-tight">Add New Contact</h1>
        <p className="text-slate-500 font-medium">Register an individual person and link them to a client company.</p>
      </div>
      
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 p-10">
        <ContactForm clients={clients} />
      </div>
    </div>
  )
}
