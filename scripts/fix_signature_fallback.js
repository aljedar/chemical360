const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src/components/signatures/signature-selector.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Add imageError state
if (!content.includes('const [imageError, setImageError] = React.useState(false)')) {
  content = content.replace(
    'const [uploadedSignature, setUploadedSignature] = React.useState<string | null>(null)',
    'const [uploadedSignature, setUploadedSignature] = React.useState<string | null>(null)\n  const [imageError, setImageError] = React.useState(false)'
  );
}

// Add useEffect to reset imageError
if (!content.includes('setImageError(false)')) {
  content = content.replace(
    '// Emit the active signature whenever it changes',
    'React.useEffect(() => { setImageError(false) }, [value])\n\n  // Emit the active signature whenever it changes'
  );
}

// Modify img tag to handle onError and fallback
const oldImgTag = '<img src={currentAutoSignature} alt="Signature" className="h-full w-full object-contain p-4 mix-blend-multiply" />';
const newImgTag = `{!imageError ? (
                <img 
                  src={currentAutoSignature} 
                  alt="Signature" 
                  className="h-full w-full object-contain p-4 mix-blend-multiply" 
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-rose-300">
                  <ImageIcon className="h-8 w-8 opacity-20" />
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Not Configured</span>
                </div>
              )}`;

content = content.replace(oldImgTag, newImgTag);

fs.writeFileSync(filePath, content);
console.log('Fixed SignatureSelector image fallback!');
