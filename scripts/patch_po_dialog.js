const fs = require('fs');
const file = 'src/components/procurement/create-po-vendor-bill-dialog.tsx';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const oldAccountBlock = `  // Preferred expense/inventory account or fallback
  const eligibleAccounts = accounts.filter(a => a.type === "EXPENSE" || a.type === "ASSET" || a.type === "LIABILITY")
  const defaultAccountId = eligibleAccounts.find(a => a.accountNumber.startsWith("5101") || a.accountNumber.startsWith("1250"))?.id || eligibleAccounts[0]?.id || ""`;

const newAccountBlock = `  // ── Smart Account Auto-Detection based on PO Items ──────────────────────────
  const eligibleAccounts = accounts.filter(a => a.type === "EXPENSE" || a.type === "ASSET" || a.type === "LIABILITY")

  const detectBestAccount = React.useCallback(() => {
    const itemText = po.items.map(i => \`\${i.description}\`.toLowerCase()).join(" ")

    // 1. Check for Machinery & Equipment / Fixed Assets
    const isMachinery = /machine|press brake|shearing|cnc|equipment|tooling|lathe|laser|cutter|compressor|generator/i.test(itemText)
    if (isMachinery) {
      const machineryAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("1104") || a.name.toLowerCase().includes("machiner"))
      if (machineryAcc) return machineryAcc.id
    }

    // 2. Check for Furniture & Office Equipment
    const isFurniture = /furniture|desk|chair|table|computer|laptop|server/i.test(itemText)
    if (isFurniture) {
      const furnitureAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("1101") || a.name.toLowerCase().includes("furniture"))
      if (furnitureAcc) return furnitureAcc.id
    }

    // 3. Check for Vehicles
    const isVehicle = /vehicle|car|truck|forklift|pickup|van/i.test(itemText)
    if (isVehicle) {
      const vehicleAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("1105") || a.name.toLowerCase().includes("vehicle"))
      if (vehicleAcc) return vehicleAcc.id
    }

    // 4. Default to Inventory (1250) for stock/raw materials or Cost of Sales (5101)
    const inventoryAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("1250"))
    if (inventoryAcc) return inventoryAcc.id

    const cosAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("5101"))
    if (cosAcc) return cosAcc.id

    return eligibleAccounts[0]?.id || ""
  }, [po.items, eligibleAccounts])

  const defaultAccountId = detectBestAccount()`;

if (content.includes(oldAccountBlock)) {
  content = content.replace(oldAccountBlock, newAccountBlock);

  // Replace defaultValue={field.value} with value={field.value}
  content = content.replace(
    `<Select onValueChange={field.onChange} defaultValue={field.value}>`,
    `<Select onValueChange={field.onChange} value={field.value}>`
  );

  fs.writeFileSync(file, content, 'utf8');
  console.log('✓ Successfully updated CreatePOVendorBillDialog with smart account detection');
} else {
  console.log('Error: oldAccountBlock pattern not found in create-po-vendor-bill-dialog.tsx');
}
