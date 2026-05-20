// test.js — Outmail API Client
const API = "http://localhost:3000";

function send(to, subject, text) {
    return fetch(`${API}/send`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to, subject, text }) }).then(r => r.json());
}

function sendHtml(to, subject, html) {
    return fetch(`${API}/sendHtml`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to, subject, html }) }).then(r => r.json());
}

function read(limit) {
    return fetch(`${API}/read`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ limit }) }).then(r => r.json());
}

// --- try it ---
send("a_belmehnouf@estin.dz", "Hey", "What's up?").then(console.log);
//sendHtml("a_belmehnouf@estin.dz", "Hey", "<h1>Hello!</h1>").then(console.log);
// read(3).then(console.log);

//read(3).then(console.log);
