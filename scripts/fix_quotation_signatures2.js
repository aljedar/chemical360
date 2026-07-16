const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src', 'components', 'quotations', 'quotation-workflow-actions.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// There is a left-over signature upload block for `approveQuotation` (around line 346):
const regex = /<div className="relative">\s*<input[\s\S]*?<\/label>\s*<\/div>/g;
content = content.replace(regex, '');

// Also we need to replace `{signatureImage ? (` with `{authorizedSignatureImage ? (` around line 346
// and change the submit button to use `authorizedSignatureImage`
content = content.replace(/{signatureImage \? \(/g, '{authorizedSignatureImage ? (');
content = content.replace(/<img src=\{signatureImage\} alt="Preview"/g, '<img src={authorizedSignatureImage} alt="Preview"');
content = content.replace(/disabled=\{isPending \|\| !authorizedName \|\| !signatureImage\}/g, 'disabled={isPending || !authorizedName || !authorizedSignatureImage}');
content = content.replace(/approveQuotation\(quotationId, approveComments, authorizedName, signatureImage\)/g, 'approveQuotation(quotationId, approveComments, authorizedName, authorizedSignatureImage)');
content = content.replace(/if \(!signatureImage\)/g, 'if (!authorizedSignatureImage)');

fs.writeFileSync(filePath, content);
console.log("Fixed quotation-workflow-actions.tsx");
