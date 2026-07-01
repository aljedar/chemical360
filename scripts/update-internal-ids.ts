import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const employees = await prisma.employee.findMany()

  let count = 0
  for (const emp of employees) {
    if (!emp.birthDate) {
      console.log(`Skipping ${emp.name} ${emp.lastName || ''} - no birthdate`)
      continue
    }

    const firstInitial = emp.name.trim().charAt(0).toUpperCase() || 'X'
    const lastInitial = emp.lastName?.trim().charAt(0).toUpperCase() || 'X'
    
    const bd = new Date(emp.birthDate)
    const dd = bd.getDate().toString().padStart(2, '0')
    const mm = (bd.getMonth() + 1).toString().padStart(2, '0')

    const internalId = `${firstInitial}${lastInitial}${dd}${mm}`

    await prisma.employee.update({
      where: { id: emp.id },
      data: { internalId }
    })
    console.log(`Updated ${emp.name} ${emp.lastName || ''} -> ${internalId}`)
    count++
  }
  
  console.log(`Successfully updated ${count} employees.`)
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })
