/* eslint-disable @typescript-eslint/no-explicit-any */
import { AuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"

import bcrypt from "bcryptjs"

import { BRAND } from "@/lib/brand"

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma as any) as any,
  providers: [
    CredentialsProvider({
      name: `${BRAND.erpName} Portal`,
      credentials: {
        username: { label: "Username", type: "text", placeholder: "e.g. Elizabeth Garcia" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null
        }

        const username = credentials.username.trim();
        
        let user = await prisma.user.findFirst({
          where: {
            OR: [
              { name: { equals: username, mode: "insensitive" } },
              { email: { equals: username, mode: "insensitive" } }
            ]
          }
        })

        if (!user) {
          // Check Employee Portal credentials (username = internalId or employeeCode or personalEmail)
          const employee = await prisma.employee.findFirst({
            where: {
              OR: [
                { internalId: { equals: username, mode: "insensitive" } },
                { employeeCode: { equals: username, mode: "insensitive" } },
                { personalEmail: { equals: username, mode: "insensitive" } }
              ]
            }
          });

          if (employee && employee.hashedPassword) {
            const isEmployeePassValid = await bcrypt.compare(credentials.password, employee.hashedPassword);
            if (isEmployeePassValid) {
              return {
                id: employee.id,
                name: `${employee.name} ${employee.lastName || ''}`.trim(),
                email: employee.personalEmail,
                role: "EMPLOYEE",
                companyId: employee.company,
                employeeId: employee.id,
              } as any;
            }
          }
          return null;
        }

        if (!user.hashedPassword) {
          return null
        }

        if (user.lockedUntil && user.lockedUntil > new Date()) {
          throw new Error("Account temporarily locked due to too many failed attempts. Try again in 15 minutes.");
        }

        const isPasswordValid = await bcrypt.compare(credentials.password, user.hashedPassword)

        if (!isPasswordValid) {
          const newFailedCount = user.failedLogins + 1;
          const lockedUntil = newFailedCount >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
          
          await prisma.user.update({
            where: { email: user.email },
            data: { 
              failedLogins: { increment: 1 },
              lockedUntil 
            }
          });
          return null
        }

        // Reset on success
        if (user.failedLogins > 0) {
          await prisma.user.update({
            where: { email: user.email },
            data: { failedLogins: 0, lockedUntil: null }
          });
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          companyId: user.companyId,
        }
      }
    })
  ],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.role = user.role
        token.companyId = user.companyId
        token.employeeId = user.employeeId
      }
      return token
    },
    async session({ session, token }: any) {
      if (token.sub && session.user) {
        session.user.id = token.sub
        session.user.role = token.role
        session.user.companyId = token.companyId
        session.user.employeeId = token.employeeId
      }
      return session
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "f638c2676-b126-4e25-b0c2-bdee68045669",
}

export async function requireAdmin() {
  const { getServerSession } = await import("next-auth")
  const session: any = await getServerSession(authOptions)
  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized: Admin privileges required.")
  }
  return session
}

export async function requireHROrAdmin() {
  const { getServerSession } = await import("next-auth")
  const session: any = await getServerSession(authOptions)
  const role = session?.user?.role
  if (!session || (role !== "ADMIN" && role !== "HR" && role !== "MANAGEMENT")) {
    throw new Error("Unauthorized: HR or Admin privileges required.")
  }
  return session
}

export async function requireEmployee() {
  const { getServerSession } = await import("next-auth")
  const session: any = await getServerSession(authOptions)
  const role = session?.user?.role
  if (!session || (role !== "EMPLOYEE" && role !== "ADMIN" && role !== "HR")) {
    throw new Error("Unauthorized: Employee access required.")
  }
  return session
}
