// Payment rules for DIY / guest sellers.
//
// A guest seller has no card processing, so a card method can never be offered
// to shoppers at their sale. Their offline methods are limited to these four.
export const GUEST_PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'check', label: 'Check' },
  { value: 'zelle', label: 'Zelle' },
  { value: 'venmo', label: 'Venmo' },
];

export const GUEST_PAYMENT_VALUES = GUEST_PAYMENT_METHODS.map((m) => m.value);

export const isGuestSeller = (user) => user?.primary_account_type === 'diy_seller';

export const guestPaymentMethods = (list = []) =>
  (list || []).filter((m) => GUEST_PAYMENT_VALUES.includes(m));

// Friendly names for the stored payment method values, so a sale never shows
// "credit_card" to an operator or a shopper.
export const PAYMENT_METHOD_LABELS = {
  cash: 'Cash',
  check: 'Check',
  cashier_check: 'Cashier Check',
  credit_card: 'Credit Card',
  debit_card: 'Debit Card',
  card: 'Card',
  venmo: 'Venmo',
  zelle: 'Zelle',
  paypal: 'PayPal',
  apple_pay: 'Apple Pay',
  google_pay: 'Google Pay',
  wire: 'Wire Transfer',
};

export const labelForMethod = (value) => {
  const key = String(value || '').trim().toLowerCase();
  if (!key) return '';
  if (PAYMENT_METHOD_LABELS[key]) return PAYMENT_METHOD_LABELS[key];
  const guest = GUEST_PAYMENT_METHODS.find((m) => m.value === key);
  if (guest) return guest.label;
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};