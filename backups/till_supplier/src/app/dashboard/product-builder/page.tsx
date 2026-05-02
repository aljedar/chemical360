import * as React from "react"
import { PageHeader } from "@/components/layout/page-header"
import { ProductBuilderRegistry } from "@/components/product-builder/product-builder-registry"
import { getManufacturingSheets } from "@/app/actions/product-builder"

export default async function ProductBuilderPage() {
  const initialSheets = await getManufacturingSheets()

  return (
      <ProductBuilderRegistry initialSheets={initialSheets} />
  )
}
