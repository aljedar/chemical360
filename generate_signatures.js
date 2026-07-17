const { createCanvas } = require('canvas')
const fs = require('fs')
const path = require('path')

const names = [
  "Ricky Reyes",
  "Raphael Constantine",
  "Elizabeth Garcia",
  "Joel Valenzuela"
]

const outputDir = path.join(__dirname, 'public', 'signatures')
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true })
}

for (const name of names) {
  const canvas = createCanvas(300, 100)
  const ctx = canvas.getContext('2d')
  
  // Background transparent
  ctx.fillStyle = 'rgba(255, 255, 255, 0)'
  ctx.fillRect(0, 0, 300, 100)
  
  // Write name
  ctx.fillStyle = '#000000'
  ctx.font = 'italic 36px "Segoe UI", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(name, 150, 50)
  
  const buffer = canvas.toBuffer('image/png')
  const filename = name.replace(/ /g, '_') + '.png'
  fs.writeFileSync(path.join(outputDir, filename), buffer)
  console.log(`Generated ${filename}`)
}
