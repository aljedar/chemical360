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
        if (credentials?.username === "jsfadmin" && credentials?.password === "0000") {
          const email = "admin@jsfgroups.com"
          let user = await prisma.user.findUnique({ where: { email } })
          if (!user) {
            user = await prisma.user.create({
              data: { 
                email, 
                name: "JSF Admin", 
                role: "ADMIN" 
              }
            })
          }
          return { id: user.id, name: user.name, email: user.email, role: user.role }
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
