import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixTotJobOrder() {
  console.log('🚀 Fixing Total Solution Industries LLC client code & Job Order ID...')

  // 1. Update Total Solution Industries LLC clientCode to "TOT"
  const client = await prisma.client.findFirst({
    where: { name: { contains: 'Total Solution' } }
  })

  if (client) {
    await prisma.client.update({
      where: { id: client.id },
      data: { clientCode: 'TOT' }
    })
    console.log(`✅ Updated client '${client.name}' clientCode to TOT (ID: ${client.id})`)
  } else {
    console.log('⚠️ Total Solution client record not found')
  }

  // 2. Update Job Order JO/12050004/002 to JO/TOT/002
  const targetJo = await prisma.jobOrder.findFirst({
    where: { jobOrderNumber: { contains: '12050004' } }
  })

  if (targetJo) {
    await prisma.jobOrder.update({
      where: { id: targetJo.id },
      data: { jobOrderNumber: 'JO/TOT/002' }
    })
    console.log(`✅ Renamed Job Order ${targetJo.id} from '${targetJo.jobOrderNumber}' to 'JO/TOT/002'`)
  } else {
    console.log('⚠️ Target Job Order JO/12050004/002 not found')
  }

  // 3. Check for any other clients with numeric clientCodes and sanitize them
  const allClients = await prisma.client.findMany({ select: { id: true, name: true, clientCode: true } })
  for (const c of allClients) {
    if (c.clientCode && /^\d+$/.test(c.clientCode.trim())) {
      const words = c.name.trim().split(/\s+/).filter(w => !['llc', 'l.l.c', 'inc', 'ltd', 'co', 'corp', 'fze', 'fz-llc', 'fzc'].includes(w.toLowerCase()))
      let derivedCode = 'GEN'
      if (words.length >= 3) derivedCode = (words[0][0] + words[1][0] + words[2][0]).toUpperCase()
      else if (words.length === 2) derivedCode = (words[0].slice(0, 2) + words[1][0]).toUpperCase()
      else if (words.length === 1) derivedCode = words[0].slice(0, 3).toUpperCase()

      await prisma.client.update({
        where: { id: c.id },
        data: { clientCode: derivedCode }
      })
      console.log(`✅ Sanitized numeric clientCode '${c.clientCode}' for '${c.name}' -> new clientCode: '${derivedCode}'`)
    }
  }
}

fixTotJobOrder().finally(() => prisma.$disconnect())
