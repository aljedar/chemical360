const fs = require('fs');
const file = 'src/app/globals.css';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const oldMediaPrint = `@media print {
  body {
    background: #ffffff !important;
    color: #000000 !important;
  }`;

const newMediaPrint = `@media print {
  body {
    background: #ffffff !important;
    color: #000000 !important;
  }
  header, nav, sidebar, aside, .print\\:hidden, [class*="print:hidden"] {
    display: none !important;
  }
  main {
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
  }`;

if (content.includes(oldMediaPrint)) {
  content = content.replace(oldMediaPrint, newMediaPrint);
  fs.writeFileSync(file, content, 'utf8');
  console.log('✓ Successfully updated globals.css print rules');
} else {
  console.log('oldMediaPrint pattern not found in globals.css');
}
