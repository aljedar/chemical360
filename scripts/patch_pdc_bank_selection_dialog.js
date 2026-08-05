const fs = require('fs');

const pdcClientPath = 'src/app/dashboard/accounts/pdc/pdc-client.tsx';
let content = fs.readFileSync(pdcClientPath, 'utf8').replace(/\r\n/g, '\n');

// Replace handleClear and add dialog state
const oldState = `export function PdcClient({ 
  initialReceipts, 
  initialPayments, 
  bankAccounts 
}: { 
  initialReceipts: any[],
  initialPayments: any[],
  bankAccounts: any[]
}) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const router = useRouter()

  const handleClear = async (type: "RECEIPT" | "PAYMENT", id: string) => {
    if (!bankAccounts || bankAccounts.length === 0) {
      toast.error("No bank accounts found to clear the cheque into.");
      return;
    }
    
    // In a real app, you'd show a modal to select WHICH bank account the cheque cleared into.
    // We'll use the first available Bank account for simplicity.
    const selectedBankId = bankAccounts[0].id;

    try {
      setIsSubmitting(true)
      await clearPDC(type, id, selectedBankId)
      toast.success("Cheque cleared successfully")
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Failed to clear cheque")
    } finally {
      setIsSubmitting(false)
    }
  }`;

const newState = `import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function PdcClient({ 
  initialReceipts, 
  initialPayments, 
  bankAccounts 
}: { 
  initialReceipts: any[],
  initialPayments: any[],
  bankAccounts: any[]
}) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [clearDialogOpen, setClearDialogOpen] = React.useState(false)
  const [selectedCheque, setSelectedCheque] = React.useState<{ type: "RECEIPT" | "PAYMENT", id: string, amount: number, ref: string } | null>(null)
  const [chosenBankId, setChosenBankId] = React.useState<string>("")
  const router = useRouter()

  React.useEffect(() => {
    if (bankAccounts && bankAccounts.length > 0 && !chosenBankId) {
      // Default to NBQ bank if available, else first bank account
      const nbq = bankAccounts.find(b => b.name.toLowerCase().includes("nbq"))
      setChosenBankId(nbq ? nbq.id : bankAccounts[0].id)
    }
  }, [bankAccounts, chosenBankId])

  const openClearModal = (type: "RECEIPT" | "PAYMENT", row: any) => {
    setSelectedCheque({
      type,
      id: row.id,
      amount: row.amount,
      ref: row.reference || row.receiptNumber || row.paymentNumber || "-"
    })
    setClearDialogOpen(true)
  }

  const confirmClearPDC = async () => {
    if (!selectedCheque || !chosenBankId) {
      toast.error("Please select a target Bank Account.")
      return
    }

    try {
      setIsSubmitting(true)
      await clearPDC(selectedCheque.type, selectedCheque.id, chosenBankId)
      toast.success("Cheque cleared into selected bank account successfully!")
      setClearDialogOpen(false)
      setSelectedCheque(null)
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Failed to clear cheque")
    } finally {
      setIsSubmitting(false)
    }
  }`;

if (content.includes(oldState)) {
  content = content.replace(oldState, newState);
}

// Replace button onClick handlers
content = content.replaceAll('onClick={() => handleClear("RECEIPT", row.id)}', 'onClick={() => openClearModal("RECEIPT", row)}');
content = content.replaceAll('onClick={() => handleClear("PAYMENT", row.id)}', 'onClick={() => openClearModal("PAYMENT", row)}');

// Append modal JSX before the last closing </div>
const dialogJsx = `
      {/* BANK SELECTION MODAL FOR CHEQUE CLEARANCE */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent className="max-w-md bg-white rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
              Select Bank Account for Cheque Deposit / Clearance
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 font-mono text-xs text-slate-700">
              <div>Cheque Reference: <span className="font-bold text-slate-900">{selectedCheque?.ref}</span></div>
              <div>Amount: <span className="font-bold text-emerald-600">AED {selectedCheque?.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
            </div>

            <div>
              <label className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2 block">
                Target Bank / Clearing Account
              </label>
              <Select value={chosenBankId} onValueChange={setChosenBankId}>
                <SelectTrigger className="w-full h-12 rounded-2xl bg-white border border-slate-200 text-slate-900 font-bold text-xs">
                  <SelectValue placeholder="Select Bank Account..." />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name} ({b.accountNumber})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="ghost" onClick={() => setClearDialogOpen(false)} className="rounded-xl font-bold">
              Cancel
            </Button>
            <Button type="button" onClick={confirmClearPDC} disabled={isSubmitting} className="rounded-xl bg-[#17686F] hover:bg-[#07292A] text-white font-bold px-6">
              Confirm & Deposit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}`;

if (!content.includes('BANK SELECTION MODAL FOR CHEQUE CLEARANCE')) {
  content = content.replace(/\s*<\/div>\s*\)\s*}\s*$/, dialogJsx);
}

fs.writeFileSync(pdcClientPath, content, 'utf8');
console.log('✓ Successfully patched pdc-client.tsx with Bank Selection Dialog!');
