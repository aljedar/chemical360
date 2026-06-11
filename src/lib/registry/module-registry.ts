import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Package, 
  ShoppingBag, 
  BarChart3, 
  Settings,
  Briefcase,
  FileSpreadsheet,
  ShoppingCart,
  Receipt,
  Zap,
  Cog,
  BookOpen
} from "lucide-react"

export interface ModuleConfig {
  id: string
  name: string
  href: string
  icon: any
  roles: string[]
  description?: string
  status?: "ACTIVE" | "BETA" | "PLANNED"
  section: "CONTROL PANEL" | "CRM & COMMERCE" | "ENGINEERING & PRODUCTION" | "SUPPLY CHAIN & STOCK" | "FINANCE & HUMAN RESOURCES" | "ACCOUNTING" | "ADMINISTRATION"
}

export const MODULE_REGISTRY: ModuleConfig[] = [
  // 1. CONTROL PANEL
  {
    id: "overview",
    name: "Command Center",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN", "SALES", "PRODUCTION", "FINANCE"],
    section: "CONTROL PANEL",
    status: "ACTIVE"
  },
  {
    id: "blueprint",
    name: "System Guide",
    href: "/dashboard/blueprint",
    icon: BookOpen,
    roles: ["ADMIN", "SALES", "PRODUCTION", "FINANCE"],
    section: "CONTROL PANEL",
    status: "ACTIVE"
  },

  // 2. CRM & COMMERCE
  {
    id: "clients",
    name: "Clients",
    href: "/dashboard/clients",
    icon: Briefcase,
    roles: ["ADMIN", "SALES"],
    section: "CRM & COMMERCE",
    status: "ACTIVE"
  },
  {
    id: "contacts",
    name: "Contacts",
    href: "/dashboard/contacts",
    icon: Users,
    roles: ["ADMIN", "SALES"],
    section: "CRM & COMMERCE",
    status: "ACTIVE"
  },
  {
    id: "enquiries",
    name: "Enquiries",
    href: "/dashboard/enquiries",
    icon: FileText,
    roles: ["ADMIN", "SALES"],
    section: "CRM & COMMERCE",
    status: "ACTIVE"
  },
  {
    id: "quotations",
    name: "Quotations",
    href: "/dashboard/quotations",
    icon: FileSpreadsheet,
    roles: ["ADMIN", "SALES"],
    section: "CRM & COMMERCE",
    status: "ACTIVE"
  },

  // 3. ENGINEERING & PRODUCTION
  {
    id: "item-master",
    name: "Item Master",
    href: "/dashboard/item-master",
    icon: Package,
    roles: ["ADMIN", "PRODUCTION", "SALES"],
    section: "ENGINEERING & PRODUCTION",
    status: "ACTIVE"
  },
  {
    id: "product-builder",
    name: "Product Builder",
    href: "/dashboard/product-builder",
    icon: Cog,
    roles: ["ADMIN", "PRODUCTION"],
    section: "ENGINEERING & PRODUCTION",
    status: "ACTIVE"
  },
  {
    id: "job-orders",
    name: "Job Orders",
    href: "/dashboard/job-orders",
    icon: Briefcase,
    roles: ["ADMIN", "PRODUCTION", "SALES"],
    section: "ENGINEERING & PRODUCTION",
    status: "ACTIVE"
  },

  // 4. SUPPLY CHAIN & STOCK
  {
    id: "suppliers",
    name: "Suppliers",
    href: "/dashboard/suppliers",
    icon: Users,
    roles: ["ADMIN", "SALES", "PRODUCTION"],
    section: "SUPPLY CHAIN & STOCK",
    status: "ACTIVE"
  },
  {
    id: "procurement",
    name: "Procurement",
    href: "/dashboard/procurement",
    icon: ShoppingCart,
    roles: ["ADMIN", "PRODUCTION", "SALES"],
    section: "SUPPLY CHAIN & STOCK",
    status: "ACTIVE"
  },
  {
    id: "stock",
    name: "Inventory",
    href: "/dashboard/stock",
    icon: ShoppingBag,
    roles: ["ADMIN", "PRODUCTION", "SALES"],
    section: "SUPPLY CHAIN & STOCK",
    status: "ACTIVE"
  },

  // 5. FINANCE & HUMAN RESOURCES
  // 5.5 ACCOUNTING
  {
    id: "finance.chart_of_accounts",
    name: "Chart of Accounts",
    href: "/dashboard/accounts/chart",
    icon: BookOpen,
    roles: ["ADMIN", "FINANCE"],
    section: "ACCOUNTING",
    status: "ACTIVE"
  },
  {
    id: "finance.journals",
    name: "Journal Entries",
    href: "/dashboard/accounts/journals",
    icon: FileText,
    roles: ["ADMIN", "FINANCE"],
    section: "ACCOUNTING",
    status: "ACTIVE"
  },
  {
    id: "invoices",
    name: "Invoices",
    href: "/dashboard/invoices",
    icon: Receipt,
    roles: ["ADMIN", "FINANCE", "SALES"],
    section: "FINANCE & HUMAN RESOURCES",
    status: "ACTIVE"
  },
  {
    id: "hr",
    name: "HR Module",
    href: "/dashboard/hr",
    icon: Users,
    roles: ["ADMIN", "FINANCE"],
    section: "FINANCE & HUMAN RESOURCES",
    status: "ACTIVE"
  },
  {
    id: "analytics",
    name: "Performance",
    href: "/dashboard/analytics",
    icon: BarChart3,
    roles: ["ADMIN", "FINANCE"],
    section: "FINANCE & HUMAN RESOURCES",
    status: "ACTIVE"
  },

  // 6. ADMINISTRATION
  {
    id: "automation",
    name: "Automation",
    href: "/dashboard/automation",
    icon: Zap,
    roles: ["ADMIN"],
    section: "ADMINISTRATION",
    status: "ACTIVE"
  },
  {
    id: "settings",
    name: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
    roles: ["ADMIN"],
    section: "ADMINISTRATION",
    status: "ACTIVE"
  }
]

export function getModulesForRole(role: string): ModuleConfig[] {
  return MODULE_REGISTRY.filter(module => module.roles.includes(role))
}
