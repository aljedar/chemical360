export const COUNTRIES = [
  { name: "United Arab Emirates", code: "AE", flag: "🇦🇪" },
  { name: "Saudi Arabia", code: "SA", flag: "🇸🇦" },
  { name: "Oman", code: "OM", flag: "🇴🇲" },
  { name: "Qatar", code: "QA", flag: "🇶🇦" },
  { name: "Kuwait", code: "KW", flag: "🇰🇼" },
  { name: "Bahrain", code: "BH", flag: "🇧🇭" },
  { name: "United Kingdom", code: "GB", flag: "🇬🇧" },
  { name: "United States", code: "US", flag: "🇺🇸" },
  { name: "India", code: "IN", flag: "🇮🇳" },
  { name: "Germany", code: "DE", flag: "🇩🇪" },
  { name: "France", code: "FR", flag: "🇫🇷" },
  { name: "China", code: "CN", flag: "🇨🇳" },
  { name: "Japan", code: "JP", flag: "🇯🇵" },
  { name: "Singapore", code: "SG", flag: "🇸🇬" },
  { name: "Australia", code: "AU", flag: "🇦🇺" },
  { name: "Canada", code: "CA", flag: "🇨🇦" },
] as const;

export type CountryName = typeof COUNTRIES[number]["name"];

export function getFlag(countryName: string): string {
  const country = COUNTRIES.find(c => c.name === countryName);
  return country ? country.flag : "🏳️";
}

export function getFlagUrl(countryName: string): string {
  const country = COUNTRIES.find(c => c.name === countryName);
  if (!country) return "https://flagcdn.com/w40/un.png";
  return `https://flagcdn.com/w40/${country.code.toLowerCase()}.png`;
}
