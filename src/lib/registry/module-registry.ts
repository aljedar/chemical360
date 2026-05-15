import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Calculator, 
  Wrench, 
  Package, 
  ShoppingBag, 
  BarChart3, 
  Settings,
  ShieldAlert,
  Building2,
  FileSpreadsheet,
  Briefcase,
  ShoppingCart,
  Receipt,
  Zap,
  Cog,
  Contact2
} from "lucide-react"

export interface ModuleConfig {
  id: string
  name: string
  href: string
  icon: any
  roles: string[]
  description?: string
  status?: "ACTIVE" | "BETA" | "PLANNED"
}

export const MODULE_REGISTRY: ModuleConfig[] = [
  {
    id: "overview",
    name: "Command Center",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN", "SALES", "PRODUCTION", "FINANCE"],
    status: "ACTIVE"
  },
  {
    id: "clients",
    name: "Clients",
    href: "/dashboard/clients",
    icon: Briefcase,
    roles: ["ADMIN", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "contacts",
    name: "Contacts",
    href: "/dashboard/contacts",
    icon: Users,
    roles: ["ADMIN", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "enquiries",
    name: "Enquiries",
    href: "/dashboard/enquiries",
    icon: FileText,
    roles: ["ADMIN", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "item-master",
    name: "Item Master",
    href: "/dashboard/item-master",
    icon: Package,
    roles: ["ADMIN", "PRODUCTION", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "product-builder",
    name: "Product Builder",
    href: "/dashboard/product-builder",
    icon: Cog,
    roles: ["ADMIN", "PRODUCTION"],
    status: "ACTIVE"
  },
  {
    id: "quotations",
    name: "Quotations",
    href: "/dashboard/quotations",
    icon: FileSpreadsheet,
    roles: ["ADMIN", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "job-orders",
    name: "Job Orders",
    href: "/dashboard/job-orders",
    icon: Briefcase,
    roles: ["ADMIN", "PRODUCTION", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "suppliers",
    name: "Suppliers",
    href: "/dashboard/suppliers",
    icon: Users,
    roles: ["ADMIN", "SALES", "PRODUCTION"],
    status: "ACTIVE"
  },
  {
    id: "procurement",
    name: "Procurement",
    href: "/dashboard/procurement",
    icon: ShoppingCart,
    roles: ["ADMIN", "PRODUCTION", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "stock",
    name: "Inventory",
    href: "/dashboard/stock",
    icon: ShoppingBag,
    roles: ["ADMIN", "PRODUCTION", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "invoices",
    name: "Invoices",
    href: "/dashboard/invoices",
    icon: Receipt,
    roles: ["ADMIN", "FINANCE", "SALES"],
    status: "ACTIVE"
  },
  {
    id: "analytics",
    name: "Performance",
    href: "/dashboard/analytics",
    icon: BarChart3,
    roles: ["ADMIN", "FINANCE"],
    status: "ACTIVE"
  },
  {
    id: "automation",
    name: "Automation",
    href: "/dashboard/automation",
    icon: Zap,
    roles: ["ADMIN"],
    status: "ACTIVE"
  },
  {
    id: "settings",
    name: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
    roles: ["ADMIN"],
    status: "ACTIVE"
  }
]

export function getModulesForRole(role: string): ModuleConfig[] {
  return MODULE_REGISTRY.filter(module => module.roles.includes(role))
}
