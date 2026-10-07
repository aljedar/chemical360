import { NextResponse } from "next/server"
import { sendVatReturnReminderAction } from "@/app/actions/tax"

export const dynamic = "force-dynamic"

/**
 * Automated Cron Job for UAE VAT Return Filing Reminder
 * UAE FTA Cycle 3 (Jedar Steel Factory):
 * - Q1: Dec 01 - Feb 28/29 -> Filing Deadline: March 28     (5 days prior: March 23)
 * - Q2: Mar 01 - May 31     -> Filing Deadline: June 28      (5 days prior: June 23)
 * - Q3: Jun 01 - Aug 31     -> Filing Deadline: September 28 (5 days prior: September 23)
 * - Q4: Sep 01 - Nov 30     -> Filing Deadline: December 28  (5 days prior: December 23)
 */
export async function GET(request: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET
    const authHeader = request.headers.get("authorization")
    const { searchParams } = new URL(request.url)
    const querySecret = searchParams.get("secret")
    const isForced = searchParams.get("force") === "true"

    // Authenticate if cronSecret is configured in environment
    if (cronSecret && authHeader !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
      return new Response("Unauthorized", { status: 401 })
    }

    // Get current UAE time (UTC + 4)
    const now = new Date()
    const uaeTime = new Date(now.getTime() + 4 * 60 * 60 * 1000)
    const currentMonth = uaeTime.getUTCMonth() + 1 // 1-12
    const currentDay = uaeTime.getUTCDate()
    const currentYear = uaeTime.getUTCFullYear()

    // Filing months: March (3), June (6), September (9), December (12)
    // 5 days prior to the 28th statutory filing deadline = 23rd of the month
    const isFiveDaysBeforeFilingDeadline = currentDay === 23 && [3, 6, 9, 12].includes(currentMonth)

    // Alternatively, 5 days before quarter period end dates (Feb 23, May 26, Aug 26, Nov 25)
    const isFiveDaysBeforeQuarterEnd = 
      (currentMonth === 2 && currentDay === 23) ||
      (currentMonth === 5 && currentDay === 26) ||
      (currentMonth === 8 && currentDay === 26) ||
      (currentMonth === 11 && currentDay === 25)

    if (!isFiveDaysBeforeFilingDeadline && !isFiveDaysBeforeQuarterEnd && !isForced) {
      return NextResponse.json({
        status: "skipped",
        message: "Today is not 5 days before a quarterly VAT deadline. No email dispatched.",
        date: uaeTime.toISOString(),
        currentDay,
        currentMonth
      })
    }

    // Determine target tax quarter
    let startDateStr = ""
    let endDateStr = ""

    if (currentMonth === 3 || (currentMonth === 2 && currentDay >= 23)) {
      // Q1: Dec 01 (prev year) to Feb 28/29
      const febDays = new Date(currentYear, 2, 0).getDate()
      startDateStr = `${currentYear - 1}-12-01`
      endDateStr = `${currentYear}-02-${febDays}`
    } else if (currentMonth === 6 || (currentMonth === 5 && currentDay >= 26)) {
      // Q2: Mar 01 to May 31
      startDateStr = `${currentYear}-03-01`
      endDateStr = `${currentYear}-05-31`
    } else if (currentMonth === 9 || (currentMonth === 8 && currentDay >= 26) || (isForced && currentMonth === 10)) {
      // Q3: Jun 01 to Aug 31 (Active quarter being filed!)
      startDateStr = `${currentYear}-06-01`
      endDateStr = `${currentYear}-08-31`
    } else {
      // Q4: Sep 01 to Nov 30
      startDateStr = `${currentYear}-09-01`
      endDateStr = `${currentYear}-11-30`
    }

    // Dispatch email to accounts@jedar.ae
    const result = await sendVatReturnReminderAction(startDateStr, endDateStr, "accounts@jedar.ae")

    return NextResponse.json({
      status: "success",
      message: "Quarterly VAT filing reminder sent to accounts@jedar.ae",
      period: result.periodName,
      deadline: result.deadlineDate,
      daysLeft: result.daysLeft,
      netVatDue: result.netVatDue,
      recipient: result.recipient
    })
  } catch (error) {
    console.error("VAT Reminder Cron Error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
