/**
 * UAE Labor Law Article 29 Compliant Annual Leave Accrual & 2-Year Sunset Engine
 * 
 * Rules:
 * 1. Accrues exactly 2.5 days per completed month from employee.joiningDate (30 days/year).
 * 2. 6-Month Probation Lock: Accrues 2.5 days/mo from Day 1, but locked from consumption on portal until 6 months completed.
 * 3. Year 2 Rollover: Unused leave from Year 1 carries over into Year 2 (ceiling: 60 days max).
 * 4. 2-Year Sunset Rule: After 2 years, unconsumed leave from Year -2 is cancelled/expired.
 *    Active balance only rolls over Year -1 (max 30) + current Year accrual (0-30). Hard ceiling <= 60 days.
 * 5. Half-day leaves (0.5 day) supported.
 */

export interface LeaveCalculationResult {
  completedMonths: number
  tenureYear: number
  isProbationLocked: boolean
  monthsUntilProbationUnlock: number
  currentYearMonths: number
  currentYearAccrued: number
  carriedOver: number
  expiredLeaveDays: number
  grossAvailable: number
  usedAnnual: number
  netAvailable: number
  accruedTotalToDate: number
  maxCeiling: number
}

export function calculateCompletedMonths(startDate: Date, endDate: Date = new Date()): number {
  if (!startDate || isNaN(startDate.getTime())) return 0
  
  let months = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth())
  if (endDate.getDate() < startDate.getDate()) {
    months--
  }
  return Math.max(0, months)
}

export function calculateEmployeeLeaveAccrual(
  employee: {
    joiningDate?: Date | string | null
    createdAt?: Date | string | null
    maxAnnualLeave?: number | null
    leaveAllowance?: number | null
    carriedOverLeave?: number | null
    leaveRequests?: Array<{
      type: string
      status: string
      days: number
      startDate?: Date | string
      createdAt?: Date | string
    }>
  },
  asOfDate: Date = new Date()
): LeaveCalculationResult {
  // Determine official start date (joiningDate or fallback to createdAt)
  const rawJoin = employee.joiningDate || employee.createdAt || asOfDate
  const joinDate = new Date(rawJoin)
  const validJoinDate = isNaN(joinDate.getTime()) ? new Date() : joinDate

  const completedMonths = calculateCompletedMonths(validJoinDate, asOfDate)
  const isProbationLocked = completedMonths < 6
  const monthsUntilProbationUnlock = isProbationLocked ? Math.max(0, 6 - completedMonths) : 0

  const tenureYear = Math.floor(completedMonths / 12) + 1
  const currentYearMonths = completedMonths % 12
  const currentYearAccrued = Math.min(30, Math.round(currentYearMonths * 2.5 * 10) / 10)

  // Total leave accrued across entire service
  const accruedTotalToDate = Math.round(completedMonths * 2.5 * 10) / 10

  // Calculate approved annual leaves taken
  const allAnnualLeaves = (employee.leaveRequests || [])
    .filter(r => r.type === "Annual Leave" && r.status === "APPROVED")

  const totalUsedAnnual = allAnnualLeaves.reduce((sum, r) => sum + (Number(r.days) || 0), 0)

  let carriedOver = 0
  let expiredLeaveDays = 0

  if (tenureYear === 1) {
    // Year 1 (Months 0 to 11): No carry-over from prior years
    carriedOver = 0
    expiredLeaveDays = 0
  } else if (tenureYear === 2) {
    // Year 2 (Months 12 to 23): Unused leave from Year 1 carries over (up to 30 days)
    // If manual carriedOverLeave exists and is higher, respect legacy, otherwise calculate from 30
    const year1Accrued = 30
    // Estimate leave taken in Year 1 vs Year 2
    carriedOver = Math.min(30, Math.max(0, (employee.carriedOverLeave !== undefined && employee.carriedOverLeave !== null && employee.carriedOverLeave > 0)
      ? employee.carriedOverLeave 
      : (year1Accrued - Math.min(year1Accrued, totalUsedAnnual))
    ))
    expiredLeaveDays = 0
  } else {
    // Year 3+ (Months 24+): 2-Year Sunset Rule
    // Year -2 is CANCELLED / EXPIRED.
    // Carry over is strictly from Year -1 (max 30 days).
    const priorYearAccrued = 30
    carriedOver = Math.min(30, (employee.carriedOverLeave && employee.carriedOverLeave > 0) 
      ? Math.min(30, employee.carriedOverLeave)
      : priorYearAccrued
    )

    // Calculate expired days from Year -2 or older that were not taken
    const theoreticalAccruedOlderYears = (tenureYear - 2) * 30
    expiredLeaveDays = Math.max(0, theoreticalAccruedOlderYears - Math.max(0, totalUsedAnnual - (carriedOver + currentYearAccrued)))
  }

  // Active 2-Year Window gross entitlement (hard ceiling <= 60 days)
  const grossAvailable = Math.min(60, Math.round((carriedOver + currentYearAccrued) * 10) / 10)

  // Net available after deducting used annual leaves (bounded between 0 and 60)
  const remainingCalculated = Math.max(0, Math.min(grossAvailable, Math.round((grossAvailable - totalUsedAnnual) * 10) / 10))
  
  // If in probation (< 6 months), employee portal cannot consume it (netAvailable = 0 for applying)
  const netAvailable = isProbationLocked ? 0 : remainingCalculated

  return {
    completedMonths,
    tenureYear,
    isProbationLocked,
    monthsUntilProbationUnlock,
    currentYearMonths,
    currentYearAccrued,
    carriedOver,
    expiredLeaveDays,
    grossAvailable,
    usedAnnual: totalUsedAnnual,
    netAvailable,
    accruedTotalToDate: remainingCalculated, // Actual accrued balance even if locked
    maxCeiling: 60
  }
}
