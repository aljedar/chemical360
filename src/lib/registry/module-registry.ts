import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Package, 
  BarChart3, 
  Settings,
  ShoppingCart,
  Receipt,
  Cog,
  BookOpen,
  Scale,
  TrendingUp,
  Building2,
  FileSignature,
  Contact2,
  Calculator,
  Factory,
  Boxes,
  Users2,
  UserCog,
  ShieldCheck,
  Clock,
  Landmark,
  WalletCards,
  CalendarDays
} from "lucide-react"

export interface ModuleConfig {
  id: string
  name: string
  href: string
  icon: any
  roles: string[]
  description?: string
  status?: "ACTIVE" | "BETA" | "PLANNED"
  section: "Control Panel" | "CRM & Commerce" | "Engineering & Production" | "Supply Chain & Stock" | "Finance & HR" | "Accounting" | "Administration"
}

export const MODULE_REGISTRY: ModuleConfig[] = [
  // 1. Control Panel
  {
    id: "dashboard",
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN", "MANAGER", "SALES", "PROCUREMENT", "HR", "FINANCE"],
    section: "Control Panel",
    status: "ACTIVE"
  },
  {
    id: "analytics",
    name: "Analytics",
    href: "/dashboard/analytics",
    icon: BarChart3,
    roles: ["ADMIN", "MANAGER"],
    section: "Control Panel",
    status: "PLANNED"
  },

  // 2. CRM & Commerce
  {
    id: "enquiries",
    name: "Enquiries",
    href: "/dashboard/enquiries",
    icon: FileText,
    roles: ["ADMIN", "SALES", "MANAGER"],
    section: "CRM & Commerce",
    status: "ACTIVE"
  },
  {
    id: "quotations",
    name: "Quotations",
    href: "/dashboard/quotations",
    icon: FileSignature,
    roles: ["ADMIN", "SALES", "MANAGER"],
    section: "CRM & Commerce",
    status: "ACTIVE"
  },
  {
    id: "crm.clients",
    name: "Client Database",
    href: "/dashboard/crm/clients",
    icon: Users,
    roles: ["ADMIN", "SALES"],
    section: "CRM & Commerce",
    status: "ACTIVE"
  },
  {
    id: "crm.contacts",
    name: "Contact List",
    href: "/dashboard/crm/contacts",
    icon: Contact2,
    roles: ["ADMIN", "SALES"],
    section: "CRM & Commerce",
    status: "ACTIVE"
  },

  // 3. Engineering & Production
  {
    id: "job_orders",
    name: "Job Orders",
    href: "/dashboard/job-orders",
    icon: Cog,
    roles: ["ADMIN", "MANAGER", "PROCUREMENT"],
    section: "Engineering & Production",
    status: "ACTIVE"
  },
  {
    id: "eng.bom",
    name: "Formulas / BOM",
    href: "/dashboard/engineering/bom",
    icon: Calculator,
    roles: ["ADMIN", "MANAGER", "PRODUCTION"],
    section: "Engineering & Production",
    status: "PLANNED"
  },
  {
    id: "eng.production",
    name: "Production Runs",
    href: "/dashboard/engineering/production",
    icon: Factory,
    roles: ["ADMIN", "PRODUCTION", "MANAGER"],
    section: "Engineering & Production",
    status: "PLANNED"
  },

  // 4. Supply Chain & Stock
  {
    id: "inventory",
    name: "Inventory",
    href: "/dashboard/inventory",
    icon: Package,
    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],
    section: "Supply Chain & Stock",
    status: "ACTIVE"
  },
  {
    id: "item_master",
    name: "Item Master",
    href: "/dashboard/item-master",
    icon: Boxes,
    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],
    section: "Supply Chain & Stock",
    status: "ACTIVE"
  },
  {
    id: "supply.procurement",
    name: "Procurement",
    href: "/dashboard/supply/procurement",
    icon: ShoppingCart,
    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],
    section: "Supply Chain & Stock",
    status: "ACTIVE"
  },

  // 5. Finance & HR
  // 5.5 Accounting
  {
    id: "finance.chart_of_accounts",
    name: "Chart of Accounts",
    href: "/dashboard/accounts/chart",
    icon: BookOpen,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.banking",
    name: "Banking",
    href: "/dashboard/accounts/banking",
    icon: Landmark,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.pdc",
    name: "PDC Management",
    href: "/dashboard/accounts/pdc",
    icon: WalletCards,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.journals",
    name: "Journal Entries",
    href: "/dashboard/accounts/journals",
    icon: FileText,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.payments.received",
    name: "Payments Received",
    href: "/dashboard/accounts/payments-received",
    icon: Receipt,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.vendor.bills",
    name: "Vendor Bills",
    href: "/dashboard/accounts/vendor-bills",
    icon: FileText,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.vendor.payments",
    name: "Vendor Payments",
    href: "/dashboard/accounts/vendor-payments",
    icon: Receipt,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.periods",
    name: "Accounting Periods",
    href: "/dashboard/accounts/periods",
    icon: CalendarDays,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.vat",
    name: "VAT Return",
    href: "/dashboard/accounts/reports/vat-return",
    icon: Calculator,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.tb",
    name: "Trial Balance",
    href: "/dashboard/accounts/reports/trial-balance",
    icon: FileText,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.pnl",
    name: "Profit & Loss",
    href: "/dashboard/accounts/reports/profit-and-loss",
    icon: TrendingUp,
    roles: ["ADMIN", "FINANCE"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.bs",
    name: "Balance Sheet",
    href: "/dashboard/accounts/reports/balance-sheet",
    icon: Building2,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.ar_aging",
    name: "AR Aging Report",
    href: "/dashboard/accounts/reports/ar-aging",
    icon: Clock,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.ap_aging",
    name: "AP Aging Report",
    href: "/dashboard/accounts/reports/ap-aging",
    icon: Clock,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Accounting",
    status: "ACTIVE"
  },
  {
    id: "invoices",
    name: "Invoices",
    href: "/dashboard/invoices",
    icon: Receipt,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Finance & HR",
    status: "ACTIVE"
  },
  {
    id: "finance.hr",
    name: "Human Resources",
    href: "/dashboard/hr",
    icon: Users2,
    roles: ["ADMIN", "HR", "MANAGER"],
    section: "Finance & HR",
    status: "BETA"
  },
  
  // 6. Administration
  {
    id: "admin.users",
    name: "User Management",
    href: "/dashboard/admin/users",
    icon: UserCog,
    roles: ["ADMIN"],
    section: "Administration",
    status: "ACTIVE"
  },
  {
    id: "admin.settings",
    name: "System Settings",
    href: "/dashboard/admin/settings",
    icon: Settings,
    roles: ["ADMIN"],
    section: "Administration",
    status: "PLANNED"
  }
]

export function getModulesForRole(role: string): ModuleConfig[] {
  return MODULE_REGISTRY.filter(module => module.roles.includes(role))
}
