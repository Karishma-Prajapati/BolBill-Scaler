import 'dotenv/config';

const { PAYPAL_CLIENT_ID, PAYPAL_SECRET, DEMO_MODE } = process.env;
const PAYPAL_BASE = process.env.PAYPAL_BASE || 'https://api-m.sandbox.paypal.com';

// Demo mode runs the whole app with NO secret keys: PayPal is simulated in memory.
// It is on when DEMO_MODE=true, or when PayPal keys are missing.
export const MOCK_MODE = DEMO_MODE === 'true' || !PAYPAL_CLIENT_ID || !PAYPAL_SECRET;

/* ======================= Real PayPal sandbox ======================= */
async function getToken() {
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_SECRET}`).toString('base64');
  const res = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error(`Auth failed: ${await res.text()}`);
  return (await res.json()).access_token;
}

async function paypal(path, options = {}) {
  const token = await getToken();
  const res = await fetch(`${PAYPAL_BASE}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...options.headers },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(`PayPal error ${res.status}: ${text}`);
  return data;
}

/* ======================= Demo mode (in memory) ======================= */
const store = new Map();
let counter = 0;
const day = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

function mockAdd({ customer, items, currency = 'USD', dueDate, status = 'DRAFT', paidDaysAgo = null }) {
  counter += 1;
  const num = String(counter).padStart(4, '0');
  const id = `DEMO-INV-${num}`;
  const total = items.reduce((s, i) => s + Number(i.quantity) * Number(i.price), 0);
  const inv = {
    id,
    status,
    detail: {
      invoice_number: num,
      invoice_date: day(0),
      currency_code: currency,
      payment_term: { due_date: dueDate },
      metadata: { create_time: new Date(Date.now() - counter * 1000).toISOString() },
    },
    primary_recipients: [{
      billing_info: {
        name: { given_name: customer.firstName, surname: customer.lastName },
        email_address: customer.email,
      },
    }],
    items,
    amount: { currency_code: currency, value: total.toFixed(2) },
    payments: { transactions: [] },
  };
  if (paidDaysAgo !== null) {
    inv.payments.transactions.push({ payment_date: new Date(Date.now() - paidDaysAgo * 86400000).toISOString() });
  }
  store.set(id, inv);
  return id;
}

if (MOCK_MODE) {
  const rajesh = { firstName: 'Rajesh', lastName: 'Sharma', email: 'demo@example.com' };
  const priya = { firstName: 'Priya', lastName: 'Verma', email: 'demo@example.com' };
  mockAdd({ customer: rajesh, items: [{ name: 'Rice (12 x Rs 90)', quantity: 1, price: 36 }], status: 'MARKED_AS_PAID', dueDate: day(3), paidDaysAgo: 0 });
  mockAdd({ customer: priya, items: [{ name: 'Wheat (5 x Rs 220)', quantity: 1, price: 12.5 }], status: 'MARKED_AS_PAID', dueDate: day(1), paidDaysAgo: 3 });
  mockAdd({ customer: rajesh, items: [{ name: 'Oil (4 x Rs 470)', quantity: 1, price: 20 }], status: 'SENT', dueDate: day(5) });
  mockAdd({ customer: priya, items: [{ name: 'Sugar (6 x Rs 220)', quantity: 1, price: 15 }], status: 'SENT', dueDate: day(-4) });
}

/* ======================= Public functions ======================= */
// customer: { firstName, lastName, email }   items: [{ name, quantity, price }]
export async function createInvoice({ customer, items, currency = 'USD', dueInDays = 7 }) {
  if (MOCK_MODE) {
    return mockAdd({ customer, items, currency, dueDate: day(dueInDays), status: 'DRAFT' });
  }
  const body = {
    detail: {
      currency_code: currency,
      payment_term: {
        term_type: 'DUE_ON_DATE_SPECIFIED',
        due_date: new Date(Date.now() + dueInDays * 86400000).toISOString().slice(0, 10),
      },
    },
    primary_recipients: [{
      billing_info: {
        name: { given_name: customer.firstName, surname: customer.lastName },
        email_address: customer.email,
      },
    }],
    items: items.map(i => ({
      name: i.name,
      quantity: String(i.quantity),
      unit_amount: { currency_code: currency, value: Number(i.price).toFixed(2) },
    })),
  };
  const draft = await paypal('/v2/invoicing/invoices', { method: 'POST', body: JSON.stringify(body) });
  return draft.href.split('/').pop();
}

export async function sendInvoice(id) {
  if (MOCK_MODE) {
    const inv = store.get(id);
    if (inv) inv.status = 'SENT';
    return {};
  }
  return paypal(`/v2/invoicing/invoices/${id}/send`, {
    method: 'POST',
    body: JSON.stringify({ send_to_recipient: true }),
  });
}

export async function getInvoice(id) {
  if (MOCK_MODE) {
    if (!store.has(id)) throw new Error('Invoice not found');
    return store.get(id);
  }
  return paypal(`/v2/invoicing/invoices/${id}`);
}

export async function listPayPalInvoices() {
  if (MOCK_MODE) return [...store.values()];
  const data = await paypal('/v2/invoicing/invoices?page=1&page_size=100');
  return data.items || [];
}

export async function remindInvoice(id, note) {
  if (MOCK_MODE) return {};
  return paypal(`/v2/invoicing/invoices/${id}/remind`, {
    method: 'POST',
    body: JSON.stringify({ subject: 'Payment reminder', note, send_to_invoicer: false }),
  });
}

export async function recordPayment(id, amount, currency = 'USD') {
  if (MOCK_MODE) {
    const inv = store.get(id);
    if (inv) {
      inv.status = 'MARKED_AS_PAID';
      inv.payments.transactions.push({ payment_date: new Date().toISOString() });
    }
    return {};
  }
  return paypal(`/v2/invoicing/invoices/${id}/payments`, {
    method: 'POST',
    body: JSON.stringify({
      method: 'OTHER',
      payment_date: new Date().toISOString().slice(0, 10),
      note: 'Paid in cash or UPI, recorded in BolBill',
      amount: { currency_code: currency, value: Number(amount).toFixed(2) },
    }),
  });
}