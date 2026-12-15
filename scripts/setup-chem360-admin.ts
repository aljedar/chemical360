import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('Jedar@2026!', 10)

  // 1. Upsert super admin accounts@jedar.ae
  const admin = await prisma.user.upsert({
    where: { email: 'accounts@jedar.ae' },
    update: {
      name: 'Super Admin',
      hashedPassword,
      role: 'ADMIN',
      failedLogins: 0,
      lockedUntil: null,
    },
    create: {
      email: 'accounts@jedar.ae',
      name: 'Super Admin',
      hashedPassword,
      role: 'ADMIN',
      companyId: 'JSF Groups',
    },
  })
  console.log(`Upserted super admin: ${admin.email} (${admin.id})`)

  // 2. Find all users with jsf in their email
  const jsfUsers = await prisma.user.findMany({
    where: {
      email: { contains: 'jsf', mode: 'insensitive' },
    },
  })

  if (jsfUsers.length === 0) {
    console.log('No JSF email users found.')
  } else {
    const jsfIds = jsfUsers.map((u) => u.id)
    // Detach any nullable User FKs / delete sessions/accounts so deletion succeeds cleanly
    await prisma.session.deleteMany({ where: { userId: { in: jsfIds } } })
    await prisma.account.deleteMany({ where: { userId: { in: jsfIds } } })
    await prisma.auditLog.updateMany({ where: { userId: { in: jsfIds } }, data: { userId: admin.id } })
    await prisma.user.deleteMany({ where: { id: { in: jsfIds } } })
    console.log(`Removed ${jsfUsers.length} JSF user(s): ${jsfUsers.map((u) => u.email).join(', ')}`)
  }

  const remaining = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true },
  })
  console.log('Remaining users:', remaining)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
