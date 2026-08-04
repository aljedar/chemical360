export function generateUniqueShortcode(name: string, takenCodes: Set<string>): string {
  const clean = name.replace(/[^a-zA-Z]/g, '').toUpperCase();
  if (clean.length < 3) {
    const candidate = clean.padEnd(3, 'X');
    if (!takenCodes.has(candidate)) return candidate;
    for (let i = 1; i <= 99; i++) {
      const alt = (clean.padEnd(2, 'X') + i).substring(0, 3);
      if (!takenCodes.has(alt)) return alt;
    }
    // Deep fallback
    for (let i = 1; i <= 999; i++) {
      const alt = String(i).padStart(3, '0');
      if (!takenCodes.has(alt)) return alt;
    }
    return candidate;
  }
  
  for (let i = 0; i < clean.length - 2; i++) {
    for (let j = i + 1; j < clean.length - 1; j++) {
      for (let k = j + 1; k < clean.length; k++) {
        const code = clean[i] + clean[j] + clean[k];
        if (!takenCodes.has(code)) {
          return code;
        }
      }
    }
  }
  
  const base = clean.substring(0, 2);
  for (let i = 1; i <= 999; i++) {
    const code = (base + i).substring(0, 3);
    if (!takenCodes.has(code)) return code;
  }
  
  // Ultimate fallback
  for (let i = 1; i <= 999; i++) {
    const code = String(i).padStart(3, '0');
    if (!takenCodes.has(code)) return code;
  }
  
  return clean.substring(0, 3);
}

/**
 * Resolves Client Shortcode Tag and GL Account Code for UI display.
 * If clientCode is numeric (e.g. 12050004), it derives the 3-letter Shortcode Tag (e.g. TOT).
 */
export function getClientTag(client: { name: string; clientCode?: string | null }, takenCodes: Set<string> = new Set()): { shortcode: string; glCode: string | null } {
  const code = client.clientCode?.trim() || "";
  const isNumeric = /^\d+$/.test(code);

  if (code && !isNumeric) {
    return { shortcode: code.toUpperCase(), glCode: null };
  }

  const shortcode = generateUniqueShortcode(client.name || "CLIENT", takenCodes);
  return {
    shortcode,
    glCode: isNumeric ? code : null
  };
}
