/* eslint-disable @typescript-eslint/no-explicit-any */
import { AuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"

export const authOptions: AuthOptions = {
  adapter: PrismaAdapter(prisma as any) as any,
  providers: [
    CredentialsProvider({
      name: "ARC Portal",
      credentials: {
        username: { label: "Username", type: "text", placeholder: "jsfadmin" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (credentials?.username === "accounts" && credentials?.password === "jsf2026") {
          return { 
            id: "cmp3w55u20000rhccii4vaccounts", 
            name: "Accounts Admin", 
            email: "accounts@jsfgroups.com", 
            role: "ADMIN" 
          }
        } else if (credentials?.username === "jsfadmin" && credentials?.password === "jsf2026") {
          return { 
            id: "cmp3w55u20000rhccii4vbemy", 
            name: "JSF Admin", 
            email: "admin@jsfgroups.com", 
            role: "ADMIN" 
          }
        } else if (credentials?.username === "hr" && credentials?.password === "jsf2026") {
          return { 
            id: "cmp53vz950000rhw8y5nahruser", 
            name: "HR User", 
            email: "hr@jsfgroups.com", 
            role: "HR" 
          }
        } else if (credentials?.username === "sales" && credentials?.password === "jsf2026") {
          return { 
            id: "cmp53vz950000rhw8y5nafdus", 
            name: "Sales User", 
            email: "sales@jsfgroups.com", 
            role: "SALES" 
          }
        } else if (credentials?.username === "ricky" && credentials?.password === "jsf2026") {
          return {
            id: "cmq2ricky000001adminjsfg",
            name: "Ricky",
            email: "ricky@jsfgroups.com",
            role: "ADMIN"
          }
        }
        return null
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
      }
      return token
    },
    async session({ session, token }: any) {
      if (token.sub && session.user) {
        session.user.id = token.sub
        session.user.role = token.role
      }
      return session
    },
  },
}
