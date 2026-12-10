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
  CalendarDays,
  Activity,
  CreditCard,
  Wrench
} from "lucide-react"

export interface ModuleConfig {
  id: string
  name: string
  href: string
  icon: any
  roles: string[]
  description?: string
  status?: "ACTIVE" | "BETA" | "PLANNED"
  section: "Control Panel" | "Sales" | "Supply Chain & Stock" | "Engineering & Production" | "Maintenance Management" | "Accountant" | "Reports" | "Administration" | "Human Resources"
}

export const MODULE_REGISTRY: ModuleConfig[] = [
  // 1. Control Panel
  {
    id: "dashboard",
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN", "MANAGER", "SALES", "PROCUREMENT", "FINANCE"],
    section: "Control Panel",
    status: "ACTIVE"
  },
  {
    id: "system_guide",
    name: "System Guide",
    href: "/dashboard/blueprint",
    icon: BookOpen,
    roles: ["ADMIN", "MANAGER"],
    section: "Control Panel",
    status: "ACTIVE"
  },
  {
    id: "approvals",
    name: "Approvals",
    href: "/dashboard/approvals",
    icon: ShieldCheck,
    roles: ["ADMIN", "MANAGER"],
    section: "Control Panel",
    status: "ACTIVE"
  },

  // 2. Sales (CRM & Commerce)
  {
    id: "crm.clients",
    name: "Customers",
    href: "/dashboard/clients",
    icon: Users,
    roles: ["ADMIN", "SALES"],
    section: "Sales",
    status: "ACTIVE"
  },
  {
    id: "crm.contacts",
    name: "Contact Persons",
    href: "/dashboard/contacts",
    icon: Contact2,
    roles: ["ADMIN", "SALES"],
    section: "Sales",
    status: "ACTIVE"
  },
  {
    id: "enquiries",
    name: "Enquiries",
    href: "/dashboard/enquiries",
    icon: FileText,
    roles: ["ADMIN", "SALES", "MANAGER"],
    section: "Sales",
    status: "ACTIVE"
  },
  {
    id: "quotations",
    name: "Quotes / Estimates",
    href: "/dashboard/quotations",
    icon: FileSignature,
    roles: ["ADMIN", "SALES", "MANAGER"],
    section: "Sales",
    status: "ACTIVE"
  },
  {
    id: "invoices",
    name: "Invoices",
    href: "/dashboard/invoices",
    icon: Receipt,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Sales",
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
    id: "product_builder",
    name: "Product Builder",
    href: "/dashboard/product-builder",
    icon: Cog,
    roles: ["ADMIN", "MANAGER", "PRODUCTION"],
    section: "Engineering & Production",
    status: "ACTIVE"
  },
  {
    id: "maintenance",
    name: "Maintenance Management",
    href: "/dashboard/maintenance",
    icon: Wrench,
    roles: ["ADMIN", "MANAGER", "PRODUCTION", "PROCUREMENT"],
    section: "Maintenance Management",
    status: "ACTIVE"
  },

  // 4. Purchases (Supply Chain & Stock)
  {
    id: "suppliers",
    name: "Vendors",
    href: "/dashboard/suppliers",
    icon: Users,
    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],
    section: "Supply Chain & Stock",
    status: "ACTIVE"
  },
  {
    id: "supply.procurement",
    name: "Purchase Orders",
    href: "/dashboard/procurement",
    icon: ShoppingCart,
    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],
    section: "Supply Chain & Stock",
    status: "ACTIVE"
  },
  {
    id: "finance.vendor.bills",
    name: "Bills",
    href: "/dashboard/accounts/vendor-bills",
    icon: FileText,
    roles: ["ADMIN", "FINANCE"],
    section: "Supply Chain & Stock",
    status: "ACTIVE"
  },
  {
    id: "inventory",
    name: "Items (Inventory)",
    href: "/dashboard/stock",
    icon: Package,
    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],
    section: "Supply Chain & Stock",
    status: "ACTIVE"
  },
  {
    id: "item_master",
    name: "Item Master",
    href: "/dashboard/item-master",
    icon: Package,
    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],
    section: "Supply Chain & Stock",
    status: "ACTIVE"
  },

  // 5. Accountant
  {
    id: "finance.receipt_vouchers",
    name: "Receipt Vouchers",
    href: "/dashboard/accounts/payments-received",
    icon: Receipt,
    roles: ["ADMIN", "FINANCE"],
    section: "Accountant",
    status: "ACTIVE"
  },
  {
    id: "finance.payment_vouchers",
    name: "Payment Vouchers",
    href: "/dashboard/accounts/vendor-payments",
    icon: CreditCard,
    roles: ["ADMIN", "FINANCE"],
    section: "Accountant",
    status: "ACTIVE"
  },
  {
    id: "finance.chart_of_accounts",
    name: "Chart of Accounts",
    href: "/dashboard/accounts/chart",
    icon: BookOpen,
    roles: ["ADMIN", "FINANCE"],
    section: "Accountant",
    status: "ACTIVE"
  },
  {
    id: "finance.journals",
    name: "Manual Journals",
    href: "/dashboard/accounts/journals",
    icon: FileText,
    roles: ["ADMIN", "FINANCE"],
    section: "Accountant",
    status: "ACTIVE"
  },
  {
    id: "finance.banking",
    name: "Banking",
    href: "/dashboard/accounts/banking",
    icon: Landmark,
    roles: ["ADMIN", "FINANCE"],
    section: "Accountant",
    status: "ACTIVE"
  },
  {
    id: "finance.pdc",
    name: "PDC Management",
    href: "/dashboard/accounts/pdc",
    icon: WalletCards,
    roles: ["ADMIN", "FINANCE"],
    section: "Accountant",
    status: "ACTIVE"
  },
  {
    id: "finance.periods",
    name: "Accounting Periods",
    href: "/dashboard/accounts/periods",
    icon: CalendarDays,
    roles: ["ADMIN", "FINANCE"],
    section: "Accountant",
    status: "ACTIVE"
  },
  // 6. Reports
  {
    id: "finance.reports.ledger",
    name: "Account Ledger",
    href: "/dashboard/accounts/reports/ledger",
    icon: BookOpen,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Reports",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.tb",
    name: "Trial Balance",
    href: "/dashboard/accounts/reports/trial-balance",
    icon: Scale,
    roles: ["ADMIN", "FINANCE"],
    section: "Reports",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.pnl",
    name: "Profit & Loss",
    href: "/dashboard/accounts/reports/profit-and-loss",
    icon: TrendingUp,
    roles: ["ADMIN", "FINANCE"],
    section: "Reports",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.bs",
    name: "Balance Sheet",
    href: "/dashboard/accounts/reports/balance-sheet",
    icon: Building2,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Reports",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.subledger",
    name: "Subledger Report",
    href: "/dashboard/accounts/reports/subledger",
    icon: BookOpen,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Reports",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.vat",
    name: "VAT Return",
    href: "/dashboard/accounts/reports/vat-return",
    icon: Calculator,
    roles: ["ADMIN", "FINANCE"],
    section: "Reports",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.ar_aging",
    name: "AR Aging Report",
    href: "/dashboard/accounts/reports/ar-aging",
    icon: Clock,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Reports",
    status: "ACTIVE"
  },
  {
    id: "finance.reports.ap_aging",
    name: "AP Aging Report",
    href: "/dashboard/accounts/reports/ap-aging",
    icon: Clock,
    roles: ["ADMIN", "FINANCE", "MANAGER"],
    section: "Reports",
    status: "ACTIVE"
  },
  // 7. Human Resources
  {
    id: "finance.hr",
    name: "HR Module",
    href: "/dashboard/hr",
    icon: Users2,
    roles: ["ADMIN", "HR", "MANAGER"],
    section: "Human Resources",
    status: "ACTIVE"
  },
  {
    id: "performance",
    name: "Performance",
    href: "/dashboard/analytics",
    icon: BarChart3,
    roles: ["ADMIN", "MANAGER", "FINANCE"],
    section: "Human Resources",
    status: "ACTIVE"
  },
  
  // 6. Administration
  {
    id: "admin.users",
    name: "User Management",
    href: "/dashboard/settings?tab=users",
    icon: UserCog,
    roles: ["ADMIN"],
    section: "Administration",
    status: "ACTIVE"
  },
  {
    id: "admin.settings",
    name: "System Settings",
    href: "/dashboard/settings?tab=appearance",
    icon: Settings,
    roles: ["ADMIN"],
    section: "Administration",
    status: "ACTIVE"
  },
  {
    id: "admin.logs",
    name: "System Logs",
    href: "/dashboard/logs",
    icon: Activity,
    roles: ["ADMIN"],
    section: "Administration",
    status: "ACTIVE"
  }
]

export function getModulesForRole(role: string): ModuleConfig[] {
  return MODULE_REGISTRY.filter(module => module.roles.includes(role))
}
