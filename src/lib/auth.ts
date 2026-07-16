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
        if (credentials?.username === "Raphael Constantine" && credentials?.password === "jsf2026") {
          return { id: "user_raphael", name: "Raphael Constantine", email: "raphael@jsfgroups.com", role: "ADMIN" }
        } else if (credentials?.username === "Elizabeth Garcia" && credentials?.password === "jsf2026") {
          return { id: "user_elizabeth", name: "Elizabeth Garcia", email: "elizabeth@jsfgroups.com", role: "ADMIN" }
        } else if (credentials?.username === "Joel Valenzuela" && credentials?.password === "jsf2026") {
          return { id: "user_joel", name: "Joel Valenzuela", email: "joel@jsfgroups.com", role: "ADMIN" }
        } else if (credentials?.username === "Ricky Reyes" && credentials?.password === "jsf2026") {
          return { id: "user_ricky", name: "Ricky Reyes", email: "ricky@jsfgroups.com", role: "ADMIN" }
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
