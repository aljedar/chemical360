const fs = require('fs');

const joPath = 'src/app/dashboard/job-orders/[id]/page.tsx';
let joContent = fs.readFileSync(joPath, 'utf8').replace(/\r\n/g, '\n');

const oldDoMap = `                      {(jobOrder.deliveryOrders || []).map((doNode) => (`;
const newDoMap = `                      {(jobOrder.deliveryOrders || []).filter((d: any) => d.status !== 'SUPERSEDED' && d.status !== 'REVISED').map((doNode: any) => (`;

if (joContent.includes(oldDoMap)) {
  joContent = joContent.replace(oldDoMap, newDoMap);
  fs.writeFileSync(joPath, joContent, 'utf8');
  console.log('✓ Successfully updated Dispatch History in job-orders/[id]/page.tsx to show active/signed DOs');
} else {
  console.log('Notice: oldDoMap pattern already updated or not found');
}
