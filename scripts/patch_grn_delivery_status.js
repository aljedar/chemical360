const fs = require('fs');

// 1. Patch inventory.ts
const invPath = 'src/app/actions/inventory.ts';
let invContent = fs.readFileSync(invPath, 'utf8').replace(/\r\n/g, '\n');

const oldInvStatusLogic = `        const newDeliveryStatus = allDelivered ? "DELIVERED" : (anyReceived ? "PARTIAL" : "PENDING")`;
const newInvStatusLogic = `        const newDeliveryStatus = allDelivered ? "DELIVERED" : (anyReceived ? "PARTIAL_DELIVERY" : "PENDING")`;

if (invContent.includes(oldInvStatusLogic)) {
  invContent = invContent.replace(oldInvStatusLogic, newInvStatusLogic);
  fs.writeFileSync(invPath, invContent, 'utf8');
  console.log('✓ Fixed deliveryStatus enum string in inventory.ts to PARTIAL_DELIVERY');
}

// 2. Patch grn.ts
const grnPath = 'src/app/actions/grn.ts';
let grnContent = fs.readFileSync(grnPath, 'utf8').replace(/\r\n/g, '\n');

const oldGrnStatusLogic = `        const newDeliveryStatus = allDelivered ? "DELIVERED" : (anyReceived ? "PARTIAL_DELIVERY" : "PENDING")`;
if (grnContent.includes(oldGrnStatusLogic)) {
  console.log('✓ Checked grn.ts deliveryStatus enum');
}
