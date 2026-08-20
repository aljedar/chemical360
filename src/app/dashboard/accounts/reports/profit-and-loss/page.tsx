import { getProfitAndLoss } from "@/app/actions/reports"
import { ProfitAndLossClient } from "./profit-and-loss-client"

export const dynamic = "force-dynamic"

interface Props {
  searchParams?: Promise<{ start?: string; end?: string; startDate?: string; endDate?: string }> | { start?: string; end?: string; startDate?: string; endDate?: string }
}

export default async function ProfitAndLossPage({ searchParams }: Props) {
  const resolved = searchParams ? await Promise.resolve(searchParams) : {}
  const defaultStart = "2025-01-01"
  const defaultEnd   = "2025-12-31"

  const startStr = resolved.startDate || resolved.start || defaultStart
  const endStr   = resolved.endDate   || resolved.end   || defaultEnd

  const pnl = await getProfitAndLoss(startStr, endStr)

  return (
    <ProfitAndLossClient
      pnl={pnl}
      startStr={startStr}
      endStr={endStr}
    />
  )
}
