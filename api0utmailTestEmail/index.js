// api/index.js
const express = require("express");
const cors = require("cors");
const { google } = require("googleapis");
const { initializeApp } = require("firebase/app");
const { getDatabase, ref, child, runTransaction } = require("firebase/database");

// ── Firebase Setup ──────────────────────────────────────────────

const firebaseApp = initializeApp({
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
    databaseURL: "",
});
const db = getDatabase(firebaseApp);

// ── Helpers ─────────────────────────────────────────────────────

// Helper to get an authenticated Gmail client for the specific request
function getGmailClient(token) {
    const oAuth = new google.auth.OAuth2(
        "",
        "",
        "http://localhost:3000/oauth2callback"
    );
    oAuth.setCredentials(token);
    return google.gmail({ version: "v1", auth: oAuth });
}

// Transaction: Deduct Credit
async function deductCredit(userKey, cost) {
    const userRef = child(ref(db), userKey);
    try {
        const result = await runTransaction(userRef, (currentData) => {
            if (currentData === null) return 0;

            // Handle { credit: 100 } or just 100
            let currentCredit = typeof currentData === "object" ? currentData.credit : currentData;
            if (typeof currentCredit !== "number") currentCredit = 0;

            if (currentCredit < cost) return; // Abort if insufficient

            // Return new state
            if (typeof currentData === "object") {
                return { ...currentData, credit: currentCredit - cost };
            }
            return currentCredit - cost;
        });

        return { success: result.committed, balance: result.snapshot.val() };
    } catch (e) {
        console.error("DB Error:", e);
        return { success: false, error: "Database error" };
    }
}

// Transaction: Refund Credit (used if Gmail API fails)
async function refundCredit(userKey, cost) {
    const userRef = child(ref(db), userKey);
    await runTransaction(userRef, (currentData) => {
        if (currentData === null) return cost;
        let currentCredit = typeof currentData === "object" ? currentData.credit : currentData;

        if (typeof currentData === "object") {
            return { ...currentData, credit: currentCredit + cost };
        }
        return currentCredit + cost;
    });
}

// Email Encoding Helpers
function encode(to, subject, body, html) {
    const lines = [
        `To: ${to}`,
        "MIME-Version: 1.0",
        `Content-Type: ${html ? "text/html" : "text/plain"}; charset=utf-8`,
        `Subject: ${subject}`,
        "",
        body,
    ];
    return Buffer.from(lines.join("\n")).toString("base64")
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function parseBody(payload) {
    if (payload.body?.data) return Buffer.from(payload.body.data, "base64").toString();
    const part = payload.parts?.find(p => p.mimeType === "text/html") || payload.parts?.find(p => p.mimeType === "text/plain");
    return part?.body?.data ? Buffer.from(part.body.data, "base64").toString() : "";
}

// ── Express ─────────────────────────────────────────────────────

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" })); // Increased limit for large tokens/emails

// Middleware to check for credentials in every request
const checkCreds = (req, res, next) => {
    if (req.path === "/") return next();
    const { api_key, google_token } = req.body;
    if (!api_key || !google_token) {
        return res.status(400).json({ success: false, error: "Missing 'api_key' or 'google_token' in request body" });
    }
    next();
};

app.use(checkCreds);

app.get("/", (req, res) => {
    res.json({
        status: "Online",
        message: "Send 'api_key' and 'google_token' in POST body.",
        github: "https://github.com/Untitled-Master/api0utmailTestEmail",
        costs: { send: 3, sendHtml: 5, read: 1 }
    });
});

// POST /send
app.post("/send", async (req, res) => {
    const COST = 3;
    const { api_key, google_token, to, subject, text } = req.body;

    if (!to || !subject || !text) return res.json({ success: false, error: "Missing to, subject, or text" });

    // 1. Deduct
    const deduction = await deductCredit(api_key, COST);
    if (!deduction.success) return res.json({ success: false, error: "Insufficient credit", balance: deduction.balance });

    // 2. Action
    try {
        const gmail = getGmailClient(google_token);
        const r = await gmail.users.messages.send({ userId: "me", requestBody: { raw: encode(to, subject, text, false) } });
        res.json({ success: true, id: r.data.id, remaining_credit: deduction.balance?.credit || deduction.balance });
    } catch (e) {
        await refundCredit(api_key, COST);
        res.status(500).json({ success: false, error: e.message, info: "Credits refunded" });
    }
});

// POST /sendHtml
app.post("/sendHtml", async (req, res) => {
    const COST = 5;
    const { api_key, google_token, to, subject, html } = req.body;

    if (!to || !subject || !html) return res.json({ success: false, error: "Missing to, subject, or html" });

    // 1. Deduct
    const deduction = await deductCredit(api_key, COST);
    if (!deduction.success) return res.json({ success: false, error: "Insufficient credit", balance: deduction.balance });

    // 2. Action
    try {
        const gmail = getGmailClient(google_token);
        const r = await gmail.users.messages.send({ userId: "me", requestBody: { raw: encode(to, subject, html, true) } });
        res.json({ success: true, id: r.data.id, remaining_credit: deduction.balance?.credit || deduction.balance });
    } catch (e) {
        await refundCredit(api_key, COST);
        res.status(500).json({ success: false, error: e.message, info: "Credits refunded" });
    }
});

// POST /read
app.post("/read", async (req, res) => {
    const COST = 1;
    const { api_key, google_token } = req.body;
    const limit = parseInt(req.body.limit) || 10;

    // 1. Deduct
    const deduction = await deductCredit(api_key, COST);
    if (!deduction.success) return res.json({ success: false, error: "Insufficient credit", balance: deduction.balance });

    // 2. Action
    try {
        const gmail = getGmailClient(google_token);
        const list = await gmail.users.messages.list({ userId: "me", maxResults: limit });
        const emails = await Promise.all((list.data.messages || []).map(async (m) => {
            try {
                const msg = await gmail.users.messages.get({ userId: "me", id: m.id });
                const h = msg.data.payload.headers;
                return {
                    id: m.id,
                    from: h.find(x => x.name === "From")?.value,
                    subject: h.find(x => x.name === "Subject")?.value,
                    snippet: msg.data.snippet,
                    body: parseBody(msg.data.payload),
                };
            } catch { return null; }
        }));
        res.json({ success: true, emails: emails.filter(Boolean), remaining_credit: deduction.balance?.credit || deduction.balance });
    } catch (e) {
        await refundCredit(api_key, COST);
        res.status(500).json({ success: false, error: e.message, info: "Credits refunded" });
    }
});

// Vercel Export
module.exports = app;

// Local Testing
if (require.main === module) {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => console.log(`⚡ API running on http://localhost:${PORT}`));
}
