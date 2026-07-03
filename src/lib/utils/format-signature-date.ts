export const formatSignatureDate = (dateVal: any) => {
  try {
    if (!dateVal) return "";
    const d = new Date(dateVal);
    const pad = (n: number) => n.toString().padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    const min = pad(d.getMinutes());
    const ss = pad(d.getSeconds());
    return `${yyyy}.${mm}.${dd} ${hh}:${min}:${ss} +04'00'`;
  } catch (e) {
    return "";
  }
}
