import 'dotenv/config'
import { getNextSequenceValue } from '../src/lib/sequences'
import { prisma } from '../src/lib/prisma'

async function testSeq() {
  const code = await getNextSequenceValue('TAX_INVOICE')
  console.log('TEST TAX INVOICE CODE GENERATED:', code)
}

testSeq().finally(() => prisma.$disconnect())
