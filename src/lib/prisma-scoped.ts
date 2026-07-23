import { prisma } from "@/lib/prisma"

/**
 * Returns a tenant-scoped company filter helper.
 * If user is ADMIN or companyId is missing, defaults to "JSF Groups" scope,
 * guaranteeing zero data access disruption for existing business records.
 */
export function getCompanyScope(session?: any): { companyId: string } {
  const userCompany = session?.user?.companyId
  const userRole = session?.user?.role

  // Admins or unassigned sessions default to "JSF Groups"
  if (!userCompany || userRole === "ADMIN") {
    return { companyId: "JSF Groups" }
  }

  return { companyId: userCompany }
}

export { prisma }
