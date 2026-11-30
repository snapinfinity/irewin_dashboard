import { z } from "zod";

/** ISO 4217 codes the admin can pick. Intl.NumberFormat throws on anything else (e.g. "€"). */
export const CURRENCY_CODES = [
  "EUR", "USD", "GBP", "INR", "AED", "AUD", "CAD", "CHF", "CNY", "DKK", "JPY",
  "NOK", "NZD", "PLN", "SAR", "SEK", "SGD", "ZAR",
] as const;

export const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine((v) => (CURRENCY_CODES as readonly string[]).includes(v), {
    message: "Select a valid currency (ISO code, e.g. EUR)",
  });

/** Required text, whitespace-only is rejected and the value is trimmed. */
export const requiredText = (message: string, max = 200) =>
  z.string().trim().min(1, message).max(max, `Must be ${max} characters or fewer`);

const isHttpUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

export const httpUrl = (message = "Enter a valid http(s) URL") =>
  z.string().trim().refine(isHttpUrl, { message });

export const optionalHttpUrl = (message = "Enter a valid http(s) URL") =>
  z.string().trim().refine((v) => v === "" || isHttpUrl(v), { message });

/** Optional non-negative number entered as a string (empty allowed). */
export const optionalAmount = z
  .string()
  .trim()
  .refine((v) => v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0), {
    message: "Enter a non-negative number",
  });
