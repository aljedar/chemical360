const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src/components/signatures/signature-selector.tsx');
let content = fs.readFileSync(filePath, 'utf8');

const regex = /\/\/ Emit the active signature whenever it changes[\s\S]*?\}, \[activeTab, currentAutoSignature, drawnSignature, uploadedSignature, onSignatureChange\]\)/;

const newUseEffect = `// Use a ref to store the latest callback to avoid infinite loops
  const onSignatureChangeRef = React.useRef(onSignatureChange)
  React.useEffect(() => {
    onSignatureChangeRef.current = onSignatureChange
  }, [onSignatureChange])

  // Emit the active signature whenever it changes
  React.useEffect(() => {
    const changeFn = onSignatureChangeRef.current
    if (!changeFn) return
    
    if (activeTab === "auto") {
      changeFn(currentAutoSignature)
    } else if (activeTab === "draw") {
      changeFn(drawnSignature)
    } else if (activeTab === "upload") {
      changeFn(uploadedSignature)
    }
  }, [activeTab, currentAutoSignature, drawnSignature, uploadedSignature])`;

content = content.replace(regex, newUseEffect);
fs.writeFileSync(filePath, content);
console.log('Fixed infinite loop!');
