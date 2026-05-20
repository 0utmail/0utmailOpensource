// auth.js — Run this ONCE to authenticate. Saves token.json & api-key.json
const fs = require("fs");
const path = require("path");
const http = require("http");
const url = require("url");
const { google } = require("googleapis");
const { exec } = require("child_process");
const { initializeApp } = require("firebase/app");
const { getDatabase, ref, get, child, push, set } = require("firebase/database");

const TOKEN_PATH = path.join(__dirname, "token.json");
const API_KEY_PATH = path.join(__dirname, "api-key.json");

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

const CREDS = {
    client_id: "",
    client_secret: "",
    redirect_uris: ["http://localhost:3000/oauth2callback"],
};

const SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
];

const auth = new google.auth.OAuth2(CREDS.client_id, CREDS.client_secret, CREDS.redirect_uris[0]);

async function checkApiKey(key) {
    if (!key) return { valid: false, reason: "No key" };
    try {
        const snap = await get(child(ref(db), key));
        if (!snap.exists()) return { valid: false, reason: "Key not found" };
        const v = snap.val();
        const credit = typeof v === "number" ? v : v?.credit;
        if (typeof credit !== "number") return { valid: false, reason: "Bad format" };
        return { valid: true, credit };
    } catch { return { valid: false, reason: "DB error" }; }
}

// ── HTML helpers ──────────────────────────────────────────

const page = (content) => `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>Outmail Auth</title>
<script src="https://cdn.tailwindcss.com"></script><script src="https://unpkg.com/lucide@latest"></script>
<style>.dot-pattern{background-color:#131010;background-image:radial-gradient(#B7B1B1 1px,transparent 1px);background-size:20px 20px;mask-image:radial-gradient(ellipse 50% 50% at 50% 50%,#000 70%,transparent 100%);}</style>
</head><body class="min-h-screen bg-[#131010] text-[#F2EDED] font-sans overflow-hidden">
<div class="fixed inset-0 z-[-1] h-full w-full bg-[#131010] pointer-events-none"><div class="absolute h-full w-full dot-pattern opacity-20"></div></div>
${content}<script>lucide.createIcons();</script></body></html>`;

const box = (title, inner) => `<div class="flex flex-col items-center justify-center min-h-screen p-6">
<div class="w-full max-w-md bg-[#131010] border border-[#B7B1B1]/20 shadow-2xl">
<div class="bg-[#1A1818] p-3 border-b border-[#B7B1B1]/20 flex items-center gap-3">
<div class="flex gap-1.5"><div class="w-2.5 h-2.5 rounded-full bg-[#B7B1B1]/20"></div><div class="w-2.5 h-2.5 rounded-full bg-[#B7B1B1]/20"></div></div>
<div class="ml-auto flex items-center gap-2 opacity-50"><i data-lucide="lock" class="w-3 h-3 text-[#B7B1B1]"></i><span class="text-[10px] font-mono text-[#B7B1B1] uppercase">${title}</span></div>
</div><div class="p-8 flex flex-col items-center text-center">${inner}</div></div></div>`;

// ── Server ────────────────────────────────────────────────

const server = http.createServer(async (req, res) => {
    const { pathname, query } = url.parse(req.url, true);

    if (pathname === "/" && !fs.existsSync(API_KEY_PATH)) {
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(page(box("API Key Required", `
            <h1 class="text-xl font-bold mb-4">Enter API Key</h1>
            <p class="text-sm text-[#B7B1B1] mb-6">Enter your API key to verify credits, then log in with Google.</p>
            <form action="/verify-key" method="GET" class="w-full space-y-4">
                <input type="text" name="key" placeholder="API Key" class="w-full bg-[#0A0909] border border-[#B7B1B1]/20 p-3 text-[#F2EDED] text-sm focus:outline-none placeholder:text-[#B7B1B1]/30" required>
                <button type="submit" class="w-full bg-[#F2EDED] text-[#131010] p-3 text-sm font-bold hover:bg-[#B7B1B1] transition-colors">Verify Key</button>
            </form>
        `)));
        return;
    }

    if (pathname === "/verify-key") {
        const key = query.key;
        if (!key) { res.writeHead(302, { Location: "/" }); res.end(); return; }
        const result = await checkApiKey(key);
        if (result.valid) {
            fs.writeFileSync(API_KEY_PATH, JSON.stringify({ key }));
            res.writeHead(302, { Location: "/" }); res.end();
        } else {
            res.writeHead(200, { "Content-Type": "text/html" });
            res.end(page(box("Error", `
                <h1 class="text-xl font-bold text-red-500 mb-2">Verification Failed</h1>
                <p class="text-sm text-[#B7B1B1] mb-6">${result.reason}</p>
                <a href="/" class="text-sm underline text-[#F2EDED]">Try Again</a>
            `)));
        }
        return;
    }

    if (pathname === "/" && fs.existsSync(API_KEY_PATH)) {
        const authUrl = auth.generateAuthUrl({ access_type: "offline", scope: SCOPES });
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(page(box("Ready", `
            <i data-lucide="code" class="w-6 h-6 text-[#F2EDED] mb-4"></i>
            <h1 class="text-xl font-bold mb-3">OAuth Listener Ready</h1>
            <p class="text-sm text-green-500 mb-4 font-mono">✓ API KEY SAVED</p>
            <a href="${authUrl}" class="underline text-blue-400 hover:text-blue-300 text-sm">Click here to Login with Google</a>
        `)));
        return;
    }

    if (pathname === "/oauth2callback") {
        const code = query.code;
        if (!code) { res.writeHead(400); res.end("No code"); return; }
        try {
            const { tokens } = await auth.getToken(code);
            auth.setCredentials(tokens);
            fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
            console.log("✅ token.json saved");

            // link email to api key in firebase
            try {
                const gmail = google.gmail({ version: "v1", auth });
                const profile = await gmail.users.getProfile({ userId: "me" });
                const email = profile.data.emailAddress;
                const { key } = JSON.parse(fs.readFileSync(API_KEY_PATH));
                const newRef = push(child(ref(db, key), "emails"));
                await set(newRef, { email, addedAt: new Date().toISOString() });
                console.log(`✅ ${email} linked to API key`);
            } catch (e) { console.error("Email link failed:", e.message); }

            res.writeHead(200, { "Content-Type": "text/html" });
            res.end(page(box("Done", `
                <h1 class="text-xl font-bold text-green-500 mb-2">✅ Authenticated!</h1>
                <p class="text-sm text-[#B7B1B1] mb-2">token.json & api-key.json saved.</p>
                <p class="text-xs text-[#B7B1B1]">You can close this window and run <code class="bg-[#0A0909] px-2 py-1">node index.js</code> to start the API.</p>
            `)));
            setTimeout(() => { console.log("Shutting down auth server."); process.exit(0); }, 3000);
        } catch (e) {
            res.writeHead(500); res.end("Auth failed: " + e.message);
        }
        return;
    }

    res.writeHead(404); res.end("Not found");
});

server.listen(3000, () => {
    console.log("🔐 Auth server on http://localhost:3000");
    const cmd = process.platform === "win32" ? "start" : process.platform === "darwin" ? "open" : "xdg-open";
    exec(`${cmd} http://localhost:3000`);
});
