BolBill: voice-first billing for India's small shopkeepers

Say a bill in your own language. BolBill turns it into an invoice, checks it for mistakes, chases late payments, and answers questions about your business, all by voice.

Built for the Scaler x Wispr Flow voice-first hackathon (theme: livelihoods and small business). It extends my earlier PayPal AI Hackathon project.

Live demo:https://voice-agent-06kh.onrender.com
Demo video: https://youtu.be/4pi4alS5NAk
The problem

Small shopkeepers, tailors and repair shops across India sell on credit ("udhaar") and note it in paper notebooks. Dues get forgotten, amounts get disputed, and chasing a regular customer feels awkward. Existing billing apps expect typing, forms and English menus, which is a barrier for people who think and speak in Hindi, Marathi, Tamil, Bengali or a mix with English, with a customer waiting and hands busy.

What it does
Speak a bill in Hindi, English, Marathi, Tamil or Bengali: "Sharma ji ko 3 kilo chawal ka bill bhejo, 100 rupaye per kilo."
Understands mixed-language speech and extracts the customer, items, prices, currency and due date.
Rupees to dollars using the latest ECB reference rate, shown on screen.
Reads the bill back aloud and waits for a big green tick or red cross. Nothing is sent without confirmation.
Safety checks: possible duplicates, amounts far above a customer's usual bill, very large bills, and a number cross-check that warns when the numbers read by the AI differ from the numbers actually spoken.
Dashboard: Paid / Waiting / Late tiles, with earnings for today, the last 7 days and this month.
Ask your business by voice: "How much did I earn today?", "Who hasn't paid me?"
Agent actions with approval: "Remind everyone who is late" drafts polite reminders and sends them after confirmation. "Sharma ne paise de diye" records a cash or UPI payment after confirmation.
