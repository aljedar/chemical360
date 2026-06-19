const fs = require('fs');
const path = './src/lib/registry/module-registry.ts';
let content = fs.readFileSync(path, 'utf8');

// Section rename
content = content.replace(/"Finance & HR"/g, '"Finance & Human Resources"');

// Fix Control Panel
content = content.replace(/id: "analytics",\s+name: "Analytics",\s+href: "\/dashboard\/analytics",\s+icon: BarChart3,\s+roles: \["ADMIN", "MANAGER"\]\,\s+section: "Control Panel",\s+status: "PLANNED"/g, `id: "system_guide",\n    name: "System Guide",\n    href: "/dashboard/blueprint",\n    icon: BookOpen,\n    roles: ["ADMIN", "MANAGER"],\n    section: "Control Panel",\n    status: "ACTIVE"`);

// Fix Engineering & Production
content = content.replace(/id: "eng.bom",\s+name: "Formulas \/ BOM",\s+href: "\/dashboard\/engineering\/bom",\s+icon: Calculator,\s+roles: \["ADMIN", "MANAGER", "PRODUCTION"\]\,\s+section: "Engineering & Production",\s+status: "PLANNED"\s+\},\s+\{\s+id: "eng.production",\s+name: "Production Runs",\s+href: "\/dashboard\/engineering\/production",\s+icon: Factory,\s+roles: \["ADMIN", "PRODUCTION", "MANAGER"\]\,\s+section: "Engineering & Production",\s+status: "PLANNED"/g, `id: "product_builder",\n    name: "Product Builder",\n    href: "/dashboard/product-builder",\n    icon: Cog,\n    roles: ["ADMIN", "MANAGER", "PRODUCTION"],\n    section: "Engineering & Production",\n    status: "ACTIVE"`);

// Move Item Master to Engineering
content = content.replace(/id: "item_master",\s+name: "Item Master",\s+href: "\/dashboard\/item-master",\s+icon: Boxes,\s+roles: \["ADMIN", "PROCUREMENT", "MANAGER"\]\,\s+section: "Supply Chain & Stock"/g, `id: "item_master",\n    name: "Item Master",\n    href: "/dashboard/item-master",\n    icon: Package,\n    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],\n    section: "Engineering & Production"`);

// Add Suppliers back to Supply Chain
content = content.replace(/id: "supply.procurement",\s+name: "Procurement",\s+href: "\/dashboard\/procurement",\s+icon: ShoppingCart,\s+roles: \["ADMIN", "PROCUREMENT", "MANAGER"\]\,\s+section: "Supply Chain & Stock",\s+status: "ACTIVE"/g, `id: "suppliers",\n    name: "Suppliers",\n    href: "/dashboard/suppliers",\n    icon: Users,\n    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],\n    section: "Supply Chain & Stock",\n    status: "ACTIVE"\n  },\n  {\n    id: "supply.procurement",\n    name: "Procurement",\n    href: "/dashboard/procurement",\n    icon: ShoppingCart,\n    roles: ["ADMIN", "PROCUREMENT", "MANAGER"],\n    section: "Supply Chain & Stock",\n    status: "ACTIVE"`);

// Fix Finance & Human Resources
content = content.replace(/id: "finance.hr",\s+name: "Human Resources",\s+href: "\/dashboard\/hr",\s+icon: Users2,\s+roles: \["ADMIN", "HR", "MANAGER"\]\,\s+section: "Finance & Human Resources",\s+status: "BETA"/g, `id: "finance.hr",\n    name: "HR Module",\n    href: "/dashboard/hr",\n    icon: Users2,\n    roles: ["ADMIN", "HR", "MANAGER"],\n    section: "Finance & Human Resources",\n    status: "ACTIVE"\n  },\n  {\n    id: "performance",\n    name: "Performance",\n    href: "/dashboard/analytics",\n    icon: BarChart3,\n    roles: ["ADMIN", "MANAGER", "FINANCE"],\n    section: "Finance & Human Resources",\n    status: "ACTIVE"`);

fs.writeFileSync(path, content);
console.log("Done");
