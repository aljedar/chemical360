"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Plus, Trash2 } from "lucide-react"
import { createJournalEntry } from "@/app/actions/accounting"
import { toast } from "sonner"

type Account = { id: string; name: string; accountNumber: string; type: string }

interface ManualJournalFormProps {
  accounts: Account[]
}

export function ManualJournalForm({ accounts }: ManualJournalFormProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [reference, setReference] = useState("")
  const [description, setDescription] = useState("")

  const [lines, setLines] = useState([
    { id: 1, accountId: "", debit: 0, credit: 0, description: "" },
    { id: 2, accountId: "", debit: 0, credit: 0, description: "" }
  ])

  const totalDebit = lines.reduce((sum, line) => sum + (Number(line.debit) || 0), 0)
  const totalCredit = lines.reduce((sum, line) => sum + (Number(line.credit) || 0), 0)
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01

  const addLine = () => {
    setLines([...lines, { id: Date.now(), accountId: "", debit: 0, credit: 0, description: "" }])
  }

  const removeLine = (id: number) => {
    if (lines.length <= 2) return // Require at least 2 lines
    setLines(lines.filter(l => l.id !== id))
  }

  const updateLine = (id: number, field: string, value: any) => {
    setLines(lines.map(l => {
      if (l.id === id) {
        const updated = { ...l, [field]: value }
        if (field === "debit" && Number(value) > 0) updated.credit = 0;
        if (field === "credit" && Number(value) > 0) updated.debit = 0;
        return updated
      }
      return l
    }))
  }

  const onSubmit = async () => {
    try {
      if (!description) {
        toast.error("Please provide a description for the journal entry.")
        return
      }
      if (!isBalanced) {
        toast.error("Journal must balance. Debits must equal Credits.")
        return
      }

      const validLines = lines.filter(l => l.accountId && (l.debit > 0 || l.credit > 0))
      if (validLines.length < 2) {
        toast.error("Please add at least two valid lines with accounts and amounts.")
        return
      }

      const invalidLine = lines.find(l => (l.debit > 0 || l.credit > 0) && (!l.accountId || !l.description))
      if (invalidLine) {
        toast.error("All lines with amounts must have an account and a narration (description).")
        return
      }

      setIsSubmitting(true)

      const result = await createJournalEntry({
        date: new Date(date),
        reference,
        description,
        sourceType: "MANUAL",
        lines: validLines.map(l => ({
          accountId: l.accountId,
          debit: Number(l.debit) || 0,
          credit: Number(l.credit) || 0,
          description: l.description
        }))
      })

      if (result.success) {
        toast.success("Journal Entry POSTED successfully")
        router.push("/dashboard/accounts/journals")
        router.refresh()
      } else {
        toast.error(result.error || "Failed to create journal entry")
      }
    } catch (error: any) {
      toast.error(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="max-w-6xl mx-auto shadow-sm border-slate-200">
      <CardHeader className="bg-slate-50 border-b pb-4">
        <CardTitle className="text-xl font-bold">New Manual Journal</CardTitle>
        <CardDescription>Create a perfectly balanced manual double-entry record.</CardDescription>
      </CardHeader>
      
      <CardContent className="pt-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Reference</Label>
            <Input placeholder="e.g. ADJ-001" value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Global Description *</Label>
            <Input placeholder="Journal narration..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>

        <div className="border rounded-md overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 border-b text-slate-600">
              <tr>
                <th className="p-3 text-left font-semibold">Account *</th>
                <th className="p-3 text-left font-semibold">Line Narration *</th>
                <th className="p-3 text-right font-semibold w-32">Debit</th>
                <th className="p-3 text-right font-semibold w-32">Credit</th>
                <th className="p-3 text-center w-16"></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={line.id} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="p-3">
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                      value={line.accountId}
                      onChange={(e) => updateLine(line.id, "accountId", e.target.value)}
                    >
                      <option value="">-- Select Account --</option>
                      {accounts.map(acc => (
                        <option key={acc.id} value={acc.id}>
                          {acc.accountNumber} - {acc.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <Input 
                      placeholder="Line detail..."
                      value={line.description}
                      onChange={(e) => updateLine(line.id, "description", e.target.value)}
                    />
                  </td>
                  <td className="p-3">
                    <Input 
                      type="number" 
                      className="text-right font-mono"
                      value={line.debit || ""}
                      onChange={(e) => updateLine(line.id, "debit", parseFloat(e.target.value) || 0)}
                    />
                  </td>
                  <td className="p-3">
                    <Input 
                      type="number" 
                      className="text-right font-mono"
                      value={line.credit || ""}
                      onChange={(e) => updateLine(line.id, "credit", parseFloat(e.target.value) || 0)}
                    />
                  </td>
                  <td className="p-3 text-center">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => removeLine(line.id)}
                      disabled={lines.length <= 2}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t">
              <tr>
                <td colSpan={2} className="p-3">
                  <Button variant="outline" size="sm" onClick={addLine} className="text-blue-600 border-blue-200 hover:bg-blue-50">
                    <Plus className="h-4 w-4 mr-2" /> Add Line
                  </Button>
                </td>
                <td className="p-3 text-right font-mono font-bold text-slate-700 border-l border-r">
                  {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="p-3 text-right font-mono font-bold text-slate-700 border-r">
                  {totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex items-center justify-between p-4 bg-slate-50 border rounded-md">
          <div className="flex items-center space-x-3">
            <span className={`px-3 py-1 text-xs font-bold rounded-full ${isBalanced ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {isBalanced ? "BALANCED" : "OUT OF BALANCE"}
            </span>
            {!isBalanced && (
              <span className="text-sm text-red-600 font-medium">
                Difference: {Math.abs(totalDebit - totalCredit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            )}
          </div>
          <Button 
            onClick={onSubmit} 
            disabled={!isBalanced || isSubmitting || totalDebit === 0}
            className="w-32 bg-slate-900"
          >
            {isSubmitting ? "Posting..." : "POST Journal"}
          </Button>
        </div>

      </CardContent>
    </Card>
  )
}
