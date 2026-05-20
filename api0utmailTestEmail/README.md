### 1. `test.js`
Replace `"YOUR_EMAIL"` with your actual email before running.

```javascript
const fs = require("fs");
const API = "https://api0utmail-test-email.vercel.app";

// Load credentials
const api_key = JSON.parse(fs.readFileSync("./api-key.json")).key;
const google_token = JSON.parse(fs.readFileSync("./token.json"));

// Helper function
const post = (path, data) => fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key, google_token, ...data })
}).then(r => r.json());

// API Wrappers
const read     = (limit) => post("/read", { limit });
const send     = (to, sub, text) => post("/send", { to, subject: sub, text });
const sendHtml = (to, sub, html) => post("/sendHtml", { to, subject: sub, html });

// --- TEST ---
(async () => {
    console.log("1. Reading:", await read(2));
    console.log("2. Sending:", await send("YOUR_EMAIL", "Test", "It works!"));
    console.log("3. HTML:",    await sendHtml("YOUR_EMAIL", "HTML", "<h1>Wow</h1>"));
})();
```

---
# Outmail API Docs

**Base URL:** `https://api0utmail-test-email.vercel.app`

### Prerequisites
You must send your credentials in the JSON body of **every** request:
1. `api_key`: Your Firebase user key (string).
2. `google_token`: Your Google OAuth token (object).

### 1. Read Inbox (-1 Credit)
```javascript
// POST /read
{
    "api_key": "...", 
    "google_token": {...},
    "limit": 5
}
```

### 2. Send Text (-3 Credits)
```javascript
// POST /send
{
    "api_key": "...", 
    "google_token": {...},
    "to": "someone@gmail.com",
    "subject": "Hello",
    "text": "World"
}
```

### 3. Send HTML (-5 Credits)
```javascript
// POST /sendHtml
{
    "api_key": "...", 
    "google_token": {...},
    "to": "someone@gmail.com",
    "subject": "Hello",
    "html": "<h1>World</h1>"
}
```
