export const PRICE = 598;
export const CART_KEY = "boj-cart-v1";
export const DRAFT_KEY = "boj-checkout-v1";
export const money = (value: number) => `${new Intl.NumberFormat("uk-UA").format(value)} ₴`;
export const quantity = (value: unknown, fallback = 1) => typeof value === "number" && Number.isFinite(value) ? Math.max(1, Math.min(99, Math.floor(value))) : fallback;

export type Draft = {
  fullName: string; phone: string; email: string; consent: boolean;
  delivery: "branch" | "courier"; city: string; carrier: string; branch: string; address: string;
  payment: "receipt" | "card";
};
export const emptyDraft: Draft = { fullName:"", phone:"", email:"", consent:false, delivery:"branch", city:"", carrier:"Нова пошта", branch:"", address:"", payment:"receipt" };
export type Errors = Partial<Record<keyof Draft, string>>;
export function contactErrors(draft: Draft): Errors {
  const errors: Errors = {};
  if (draft.fullName.trim().split(/\s+/).filter(part => /\p{L}/u.test(part)).length < 2) errors.fullName = "Вкажи ім’я та прізвище";
  const phone = draft.phone.replace(/[\s()\-]/g, "");
  if (!/^(?:\+380\d{9}|380\d{9}|0\d{9})$/.test(phone)) errors.phone = "Перевір номер телефону";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) errors.email = "Вкажи коректну email-адресу";
  if (!draft.consent) errors.consent = "Потрібна згода, щоб перейти далі";
  return errors;
}
export function deliveryErrors(draft: Draft): Errors {
  const errors: Errors = {};
  if (draft.city.trim().length < 2) errors.city = "Вкажи місто або населений пункт";
  if (!draft.carrier.trim()) errors.carrier = "Обери службу доставки";
  if (draft.delivery === "branch" && !draft.branch.trim()) errors.branch = "Вкажи відділення або поштомат";
  if (draft.delivery === "courier" && draft.address.trim().length < 5) errors.address = "Вкажи вулицю, будинок і квартиру, якщо є";
  return errors;
}
export function readDraft(value: unknown): Draft {
  const result = { ...emptyDraft };
  if (!value || typeof value !== "object") return result;
  const raw = value as Record<string, unknown>;
  for (const key of ["fullName", "phone", "email", "city", "branch", "address"] as const) if (typeof raw[key] === "string") result[key] = raw[key].slice(0, 200);
  if (typeof raw.consent === "boolean") result.consent = raw.consent;
  if (raw.delivery === "courier") result.delivery = "courier";
  if (raw.payment === "card") result.payment = "card";
  if (raw.carrier === "Укрпошта") result.carrier = "Укрпошта";
  return result;
}
