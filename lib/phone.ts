// Phone numbers are stored in E.164 (+919876543210). Indian mobiles can be typed as 10 digits.
export function normalizePhone(input: string): string | null {
  const raw = input.replace(/[\s\-().]/g, "");
  if (/^[6-9]\d{9}$/.test(raw)) return "+91" + raw; // 98765 43210
  if (/^0[6-9]\d{9}$/.test(raw)) return "+91" + raw.slice(1); // 098765 43210
  if (/^(\+?91)[6-9]\d{9}$/.test(raw)) return "+91" + raw.slice(-10); // +91 / 91 prefix
  if (/^\+[1-9]\d{7,14}$/.test(raw) && !raw.startsWith("+91")) return raw; // other countries
  return null;
}

/** +919876543210 → +91 98765 43210 */
export function formatPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** +919876543210 → +91 ••••• •3210 */
export function maskPhone(e164: string): string {
  return e164.length > 6 ? `${e164.slice(0, 3)} ••••• •${e164.slice(-4)}` : e164;
}
