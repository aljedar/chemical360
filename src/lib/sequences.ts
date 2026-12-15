import { prisma } from "@/lib/prisma"

export async function getNextSequenceValue(key: string): Promise<string> {
  const currentYear = new Date().getFullYear();
  
  // Use a transaction for atomic operations
  return await prisma.$transaction(async (tx) => {
    const config = await tx.sequenceConfig.findUnique({
      where: { key }
    });

    if (!config) {
      throw new Error(`Sequence key '${key}' not found in database. Please run the seed script or add it via System Settings.`);
    }

    let updated;
    if (config.resetPeriod === "YEARLY" && config.lastResetYear !== currentYear) {
      updated = await tx.sequenceConfig.update({
        where: { id: config.id },
        data: {
          currentValue: 1,
          lastResetYear: currentYear
        }
      });
    } else {
      updated = await tx.sequenceConfig.update({
        where: { id: config.id },
        data: {
          currentValue: { increment: 1 }
        }
      });
    }

    let nextValue = updated.currentValue;

    let yearString = "";
    if (updated.includeYear && updated.yearFormat) {
      yearString = updated.yearFormat === "YY" 
        ? currentYear.toString().slice(-2) 
        : currentYear.toString();
    }

    const paddedNumber = nextValue.toString().padStart(updated.padLength, '0');
    
    // Custom formats for specific keys
    if (key === "JOB_ORDER") {
      // JO/[CODE]/XXX is handled differently, it just returns the number part, and the caller wraps it.
      // Wait, the instructions said:
      // "JOB_ORDER and DELIVERY_ORDER also embed the client's shortcode in the middle (JO/[CODE]/001) — this is NOT part of the sequence counter itself, keep that as a separate formatting step around the numeric sequence."
      // This means the prefix in DB should just be "" for these? Or the caller ignores the prefix?
      // If we just return paddedNumber for those, it's easier.
      // But the instructions for seed data: JOB_ORDER -> prefix: "JO/", padLength: 3.
      // Let's just construct prefix + year + padding, but if includeYear is false, it's prefix + padding.
    }

    const midDelimiter = yearString && key !== "QUOTATION" && key !== "PROFORMA_INVOICE" && key !== "TAX_INVOICE" && key !== "CREDIT_NOTE" && key !== "CUSTOMER_RECEIPT" && key !== "CUSTOMER_PAYMENT" && key !== "VENDOR_PAYMENT" && key !== "LEAVE_REQUEST" ? "-" : ""; 
    
    // The exact formats in the codebase:
    // JSF-TINV-YYYY-XXXX -> prefix "JSF-TINV-", year "YYYY", then "-XXXX"? Wait, if prefix is JSF-TINV-, and year is YYYY, it becomes JSF-TINV-YYYY0001. We need a dash after year.
    // Let's add a condition: if yearString is present, append a delimiter if the prefix doesn't end in one or depending on the format.
    // Better: let's strictly format according to the seed table.
    
    if (updated.includeYear) {
      if (key === "QUOTATION") {
        // JSF/QTN/YY/XXX
        return `${updated.prefix}${yearString}/${paddedNumber}`;
      } else if (key === "TAX_INVOICE") {
        // JSF/TINV/26/XXX
        const yr2 = currentYear.toString().slice(-2);
        return `JSF/TINV/${yr2}/${paddedNumber.padStart(3, '0')}`;
      } else if (key === "PROFORMA_INVOICE") {
        // JSF/PINV/26/XXX
        const yr2 = currentYear.toString().slice(-2);
        return `JSF/PINV/${yr2}/${paddedNumber.padStart(3, '0')}`;
      } else if (key === "PURCHASE_ORDER") {
        // JSF/PO/26/XXX
        const yr2 = currentYear.toString().slice(-2);
        return `JSF/PO/${yr2}/${paddedNumber.padStart(3, '0')}`;
      } else if (key === "CUSTOMER_RECEIPT" || key === "CUSTOMER_PAYMENT" || key === "VENDOR_PAYMENT" || key === "CREDIT_NOTE" || key === "LEAVE_REQUEST") {
        // JSF-TINV-YYYY-XXXX
        return `${updated.prefix}${yearString}-${paddedNumber}`;
      }
    }
    
    // Default format
    return `${updated.prefix}${paddedNumber}`;
  });
}
