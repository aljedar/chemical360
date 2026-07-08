export function getUaeStartOfDay(dateRaw: Date | string): Date {
  const d = new Date(dateRaw);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dubai',
    year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const parts = formatter.formatToParts(d);
  const year = parts.find(p => p.type === 'year')!.value;
  const month = parts.find(p => p.type === 'month')!.value;
  const day = parts.find(p => p.type === 'day')!.value;
  
  return new Date(`${year}-${month}-${day}T00:00:00+04:00`);
}

export function getUaeEndOfDay(dateRaw: Date | string): Date {
  const d = new Date(dateRaw);
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dubai',
    year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const parts = formatter.formatToParts(d);
  const year = parts.find(p => p.type === 'year')!.value;
  const month = parts.find(p => p.type === 'month')!.value;
  const day = parts.find(p => p.type === 'day')!.value;
  
  return new Date(`${year}-${month}-${day}T23:59:59.999+04:00`);
}
