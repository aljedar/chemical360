import { getProfitAndLoss } from "@/app/actions/reports"
import { ProfitAndLossClient } from "./profit-and-loss-client"

export const dynamic = "force-dynamic"

interface Props {
  searchParams: { start?: string; end?: string }
}

export default async function ProfitAndLossPage({ searchParams }: Props) {
  const now = new Date()
  const defaultStart = `${now.getFullYear()}-01-01`
  const defaultEnd   = `${now.getFullYear()}-12-31`

  const startStr = searchParams.start || defaultStart
  const endStr   = searchParams.end   || defaultEnd

  const pnl = await getProfitAndLoss(startStr, endStr)

  return (
    <ProfitAndLossClient
      pnl={pnl}
      startStr={startStr}
      endStr={endStr}
    />
  )
}
