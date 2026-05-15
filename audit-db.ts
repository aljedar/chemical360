import { PrismaClient } from '@prisma/client'
import * as dotenv from 'dotenv'
dotenv.config()

const prisma = new PrismaClient()

async function audit() {
  console.log('Auditing "arcdb" isolation...')
  
  const tables: any[] = await prisma.$queryRaw`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`
  
  const tableNames = tables.map(t => t.table_name)
  console.log('Found tables:', tableNames)
  
  const foreignTables = tableNames.filter(name => 
    !['ItemMaster', 'StockBatch', 'StockMovement', 'GoodsReceiptNotice', 'GRNItem', 
      'MaterialIssueNotice', 'MINItem', 'StockAdjustment', 'AdjustmentItem', 
      'Supplier', 'PurchaseOrder', 'PurchaseOrderItem', 'Enquiry', 'Quotation', 
      'JobOrder', 'ChatMessage', 'User', 'Account', 'Session', 'VerificationToken',
      '_prisma_migrations'].includes(name)
  )

  if (foreignTables.length === 0) {
    console.log('SUCCESS: Database is clean and contains only ARC project tables.')
  } else {
    console.warn('WARNING: Found tables that might belong to other projects:', foreignTables)
  }
}

audit()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
