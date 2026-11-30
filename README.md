# BolBill 🎙️ Say the bill. We send it.

**A voice-first billing assistant for India's small shopkeepers.** Speak a bill in Hindi or English, hear it read back, tap one big green tick, and BolBill sends it as an invoice. Then ask "Who hasn't paid me?" and hear the answer.

Built for the **Scaler x Wispr Flow voice-first hackathon** (theme: *Livelihoods and small business*). It extends my earlier PayPal AI Hackathon project.

| | |
|---|---|
| 🌐 Live demo | https://voice-agent-06kh.onrender.com |
| 🎬 Demo video (under 3 min) | https://youtu.be/4pi4alS5NAk |
| ▶️ Run it in one command | `docker compose up --build` (no keys needed) |

---

## The problem
Kirana owners, tailors and repair shops across India sell on credit ("udhaar") and note it in paper notebooks. Dues get forgotten, amounts get disputed, and chasing a regular customer feels awkward, so money is lost every month.

Existing billing apps assume typing, forms and English menus. That does not fit someone who thinks in Hindi, Marathi, Tamil or Bengali (often mixed with English), with a customer waiting and both hands busy.

## The solution
BolBill makes **speaking the only thing you need to do**.

1. **Tap the mic and say the bill:** *"Sharma ji ko 3 kilo chawal ka bill bhejo, 100 rupaye per kilo."*
2. **Hear it back:** the app reads the customer, amount and due date aloud, so even someone who cannot read comfortably can check it.
3. **Tap the big green tick:** the invoice is created and sent. Red cross cancels.
4. **Ask your business:** *"How much did I earn today?"*, *"Who hasn't paid me?"*, *"Remind everyone who is late."*

### Why voice comes first
- Hands are busy serving customers, and Indian-language keyboards are slow.
- Real speech mixes languages ("Hinglish"), which modern speech AI can handle.
- The spoken read-back is how a non-reader verifies an amount before money moves.
- Without voice, the product has no way to be used.

---

## Features

| Feature | What it does |
|---|---|
| **Voice billing** | Speak a bill in Hindi, English, Marathi, Tamil or Bengali. The app extracts customer, items, prices, currency and due date. |
| **Hindi interface** | Select हिन्दी and the whole screen, the read-back and the answers switch to Hindi, spoken with a Hindi voice. |
| **Rupees to dollars** | Amounts spoken in rupees are converted with the latest ECB reference rate and shown on screen. |
| **Read-back and confirm** | Nothing is sent until the user taps the green tick. |
| **Mistake guard** | Warns about duplicate bills, amounts far above a customer's usual bill, very large bills, and numbers the AI may have misheard (see below). |
| **Dashboard** | Paid / Waiting / Late tiles, money still to collect, and earnings for today and the last 7 days. |
| **Ask by voice** | Questions about earnings and unpaid bills, answered aloud. |
| **Agent actions, with approval** | "Remind everyone who is late" drafts polite reminders in each customer's language. "Sharma ne paise de diye" marks a cash or UPI payment. Both show a confirmation card first. |

### Safety by design
Voice is easy to mishear, so every action that moves money or messages a customer has a safety net:

| Risk | Safeguard |
|---|---|
| AI reads a number wrongly | The numbers the AI extracted are compared with the numbers actually in the transcript. A mismatch shows a warning and changes the button to "Send anyway". |
| Duplicate or typo bill | Warns on the same amount to the same customer within 10 minutes, or an amount more than 4x their usual bill. |
| Accidental send | Read-back plus an explicit tick. The server also refuses to send a flagged bill unless it was acknowledged. |
| Maths errors by the AI | The AI only understands language. **Currency conversion and arithmetic are done in code.** |
| Model outages | Automatic retries, and a fallback model. |

---

## Quick start

### Option 1: Docker (no keys needed)
```bash
git clone https://github.com/YOUR_USERNAME/bolbill-scaler.git
cd bolbill-scaler
docker compose up --build
```
Open **http://localhost:3000** in **Chrome** (or Edge) and allow the microphone. Stop with `Ctrl+C`.

### Option 2: Node.js (18 or newer)
```bash
npm install
npm start
```

With no keys, BolBill starts in **demo mode**.

| | Demo mode (default, no keys) | Real mode (with keys) |
|---|---|---|
| Invoices | Simulated in memory, with 4 sample bills | Real PayPal **sandbox** invoices |
| Understanding speech | Built-in rules (simple sentences) | Google Gemini (free-form, mixed language) |
| Dashboard | Sample data plus anything you create | Reads every invoice from your PayPal sandbox |
| Needs | Nothing | PayPal and Gemini keys |

### Real mode
1. Copy `.env.example` to `.env` and fill it in. Set `DEMO_MODE=false`.
2. In the [PayPal Developer Dashboard](https://developer.paypal.com), create a **Merchant** sandbox app with **Invoicing** enabled, plus a **Business** and a **Personal** sandbox account. Use **United States** for both, because PayPal blocks invoices to customers in India.
3. Get a free Gemini key at https://aistudio.google.com/apikey.
4. Put your sandbox **Personal** account email in `contacts.json`.
5. Start with `docker compose up --build` or `npm start`.

---

## Try it (2 minutes)

**Speak or type a bill.** Tap the mic, or tap the example button and press **Go / चलो**:

| Language | Sentence |
|---|---|
| Hinglish | `Sharma ji ko 3 kilo chawal ka bill bhejo, 100 rupaye per kilo` |
| Hindi | `शर्मा जी को 3 किलो चावल, 100 रुपये किलो` |
| English | `Bill Sharma for 2 kg wheat at 40 rupees each` |

You should see the rupee amount, the dollar conversion and the exchange rate, with the bill read aloud. Tap the green tick to send.

**Ask your business:** *"How much did I earn today?"*, *"Who has not paid me?"*, or *"Remind everyone who is late"* (then confirm).

**Test the guard:** send the same bill twice within 10 minutes and look for the duplicate warning.

**Mark a payment:** tap **Mark as paid** twice on a waiting bill.

> **Tip for judges:** speech recognition needs Chrome or Edge and microphone permission. The text box and example buttons work everywhere. In demo mode, speak customer names that exist in `contacts.json` (Sharma / शर्मा is included).

---

## How it works

```mermaid
flowchart LR
  A[Shopkeeper speaks] --> B[Browser speech recognition]
  B --> C[POST /api/parse]
  C --> D{Gemini key?}
  D -- yes --> E[Gemini understands the sentence]
  D -- no --> F[Built-in rules]
  E --> G[Convert rupees to USD in code]
  F --> G
  G --> H[Safety checks]
  H --> I[Read back aloud + confirm]
  I --> J[Create and send invoice]
  J --> K[Dashboard: Paid / Waiting / Late]
```

### Tech stack
- **Backend:** Node.js, Express
- **Frontend:** a single static page (HTML, CSS, JavaScript) with the browser's Web Speech API for voice in and out
- **AI:** Google Gemini (`@google/genai`), JSON output at temperature 0, with retries and a fallback model
- **Payments:** PayPal Invoicing v2 API (sandbox): create, send, list, remind, record payment
- **Exchange rates:** Frankfurter (ECB reference rates), with a built-in fallback rate
- **Packaging and hosting:** Docker, Render

### Project structure
```
.
├── src/
│   ├── server.js        API routes, AI calls, safety checks, demo-mode rules
│   └── paypal.js        PayPal sandbox client, plus the in-memory demo mode
├── public/
│   └── index.html       The whole interface (Hindi and English)
├── contacts.json        Customer list used to match spoken names
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── LICENSE
```

### API
| Route | Purpose |
|---|---|
| `POST /api/parse` | Speech text to a structured invoice, with warnings |
| `POST /api/invoice/send` | Create and send the invoice |
| `GET /api/invoices` | Dashboard list with Paid / Waiting / Late |
| `GET /api/summary` | Earnings (today, 7 days, month), waiting and late totals |
| `POST /api/ask` | Voice questions about the business |
| `POST /api/remind/send` | Send confirmed reminders |
| `POST /api/invoice/:id/paid` | Record a cash or UPI payment |
| `POST /api/reminder/:id` | Draft one reminder |

---

## Configuration
| Variable | Purpose |
|---|---|
| `DEMO_MODE` | `true` runs with no keys. Set `false` when you add real keys. |
| `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `PAYPAL_BASE` | PayPal sandbox credentials |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL` | Gemini access and model names |
| `FALLBACK_USD_INR` | Rate used if the exchange-rate service is unreachable |
| `MAX_INVOICE_USD` | Amount that triggers a "large bill" warning |
| `TZ_NAME` | Time zone for "today" in earnings (default `Asia/Kolkata`) |
| `PORT` | Server port (default 3000) |

---

## Troubleshooting
| Problem | Fix |
|---|---|
| `localhost refused to connect` | The server is not running. Start it and wait for `Running on http://localhost:3000`. |
| Port 3000 is busy | `PORT=3001 npm start` (PowerShell: `$env:PORT="3001"; npm start`). |
| Mic does nothing | Use Chrome or Edge, allow the microphone, or use the text box. |
| Answers sound English, not Hindi | Your device may lack a Hindi voice. Edge has one built in. On Windows: Settings, Time & language, Speech, Add voices, Hindi. |
| `INR_FOREIGN_CURRENCY_BLOCKED` from PayPal | Your sandbox accounts are set to India. Create US accounts. |
| Gemini says a model is not found | Model names change. Pick a current one in Google AI Studio and set `GEMINI_MODEL`. |
| Docker will not start | Open Docker Desktop first. |

---

## Limitations and next steps
- **Sandbox and demo data only.** No real money moves.
- **PayPal cannot invoice customers inside India**, so a real launch for domestic credit needs **UPI payment links**, which is the first next step.
- Speech recognition can struggle in noisy shops and with strong accents, which is why every bill is read back and confirmed.
- Marathi, Tamil and Bengali are understood by voice, but the screen text is currently in Hindi and English only.
- Invoices in real mode are read from PayPal. The contact book is a simple JSON file.
- Exchange rates are ECB daily reference rates, not live market rates.

**Roadmap:** UPI payment links, WhatsApp input and reminders, full Marathi, Tamil and Bengali interface, offline mode, and a pilot with 100 shopkeepers measuring daily use, speech accuracy and days-to-payment.

## License
MIT. See [LICENSE](LICENSE).
