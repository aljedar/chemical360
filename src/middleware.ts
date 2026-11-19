import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const role = token?.role
    const pathname = req.nextUrl.pathname

    // 1. Employee Login Page Handling
    if (pathname === "/emp/login") {
      if (token && role === "EMPLOYEE") {
        return NextResponse.redirect(new URL("/emp", req.url))
      }
      return NextResponse.next()
    }

    // 2. Protected Employee Portal (/emp)
    if (pathname.startsWith("/emp")) {
      if (!token) {
        return NextResponse.redirect(new URL("/emp/login", req.url))
      }
      return NextResponse.next()
    }

    // 3. Employee Role Lockdown - Cannot access dashboard
    if (role === "EMPLOYEE") {
      if (pathname.startsWith("/dashboard")) {
        return NextResponse.redirect(new URL("/emp", req.url))
      }
    }

    // 4. HR Role Lockdown - Restricted to /dashboard/hr
    if (role === "HR") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.next()
      }

      if (pathname === "/dashboard" || pathname === "/dashboard/") {
        return NextResponse.redirect(new URL("/dashboard/hr", req.url))
      }

      if (pathname.startsWith("/dashboard") && !pathname.startsWith("/dashboard/hr")) {
        return NextResponse.redirect(new URL("/dashboard/hr", req.url))
      }
    }

    return NextResponse.next()
  },
  {
    secret: process.env.NEXTAUTH_SECRET || "f638c2676-b126-4e25-b0c2-bdee68045669",
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname
        // Allow public access to /emp/login
        if (pathname === "/emp/login") return true
        // Allow /emp routes through to the middleware function for custom redirect to /emp/login
        if (pathname.startsWith("/emp")) return true
        return !!token
      },
    },
  }
)

export const config = {
  // Protect all /dashboard routes, /emp routes, and /api routes (except /api/auth, /api/pusher, /api/cron)
  matcher: [
    "/dashboard/:path*",
    "/emp/:path*",
    "/api/((?!auth|pusher|cron).*)",
  ]
}
