/* eslint-disable @typescript-eslint/no-explicit-any */
import { AuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"

import bcrypt from "bcryptjs"

const loginAttempts = new Map<string, { count: number, lockUntil: number }>();

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma as any) as any,
  providers: [
    CredentialsProvider({
      name: "ARC Portal",
      credentials: {
        username: { label: "Username", type: "text", placeholder: "e.g. Elizabeth Garcia" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null
        }

        const username = credentials.username;
        const attempt = loginAttempts.get(username);
        
        if (attempt && attempt.lockUntil > Date.now()) {
          throw new Error("Account temporarily locked due to too many failed attempts. Try again in 15 minutes.");
        }

        const user = await prisma.user.findFirst({
          where: { name: username }
        })

        if (!user || !user.hashedPassword) {
          return null
        }

        const isPasswordValid = await bcrypt.compare(credentials.password, user.hashedPassword)

        if (!isPasswordValid) {
          const currentCount = attempt ? attempt.count + 1 : 1;
          if (currentCount >= 5) {
            loginAttempts.set(username, { count: currentCount, lockUntil: Date.now() + 15 * 60 * 1000 });
          } else {
            loginAttempts.set(username, { count: currentCount, lockUntil: 0 });
          }
          return null
        }

        // Reset on success
        loginAttempts.delete(username);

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
      }
      return token
    },
    async session({ session, token }: any) {
      if (token.sub && session.user) {
        session.user.id = token.sub
        session.user.role = token.role
        session.user.companyId = token.companyId
      }
      return session
    },
  },
}

export async function requireAdmin() {
  const { getServerSession } = await import("next-auth")
  const session: any = await getServerSession(authOptions)
  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized: Admin privileges required.")
  }
  return session
}
