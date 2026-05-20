import React from 'react';
import { ArrowRight, Terminal, Code2, Command, Zap, Mail, BarChart3, Globe2, ShieldCheck, Users, Cpu } from 'lucide-react';

const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.18) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

export default function LandingTest() {
  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col">
      <DotPattern />

      {/* Top nav */}
      <header className="relative z-10 border-b border-border/60 bg-background/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 md:px-6 flex items-center justify-between h-14 md:h-16">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-7 h-7 rounded-md border border-border bg-muted/50">
              <Command size={15} className="text-foreground" />
            </div>
            <div className="flex items-center gap-1">
              <span className="text-sm font-semibold tracking-tight">0utmail</span>
              <span className="px-1.5 py-0.5 text-[10px] rounded-full border border-emerald-500/40 text-emerald-400 font-medium tracking-wide">
                BETA
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-muted-foreground">
            <button className="hover:text-foreground transition-colors">Features</button>
            <button className="hover:text-foreground transition-colors">Pricing</button>
            <button className="hover:text-foreground transition-colors">Docs</button>
          </nav>

          <div className="flex items-center gap-2">
            <button className="hidden sm:inline-flex h-8 px-3 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
              Log In
            </button>
            <button className="inline-flex h-8 px-3 rounded-md bg-foreground text-background text-xs font-semibold hover:bg-foreground/90 transition-colors items-center gap-1.5">
              Get API Key <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 flex-1">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-10 md:py-16 space-y-16">
          {/* Hero */}
          <section className="grid md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-10 items-start">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
                v1.0 Public Beta is Live
              </div>
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-semibold tracking-tight leading-tight">
                Email infra for
                <br />
                developers.
              </h1>
              <p className="text-sm md:text-base text-muted-foreground max-w-xl">
                The best API to reach your users. Design with React, manage templates with Excel, and test in our live playground.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <button className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-md bg-foreground text-background text-xs md:text-sm font-semibold hover:bg-foreground/90 transition-colors">
                  Start Building <ArrowRight size={14} />
                </button>
                <button className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-md border border-border text-xs md:text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors font-medium">
                  Get API Key
                </button>
              </div>
              <div className="inline-flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1 text-[11px] font-mono text-muted-foreground">
                <span className="px-1.5 py-0.5 rounded bg-muted/60 border border-border text-[10px] font-semibold">npm</span>
                <span>install 0utmailcore</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-muted-foreground">
                {['APP', 'JSON', 'API', 'Inbox', 'Analytics'].map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-full border border-border bg-muted/40 text-[10px] font-medium tracking-wide"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Right hero: logos strip */}
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-4 shadow-sm">
                <p className="text-[11px] text-muted-foreground mb-3">Trusted by teams shipping quickly:</p>
                <div className="flex flex-wrap gap-3 text-xs font-semibold text-muted-foreground/80">
                  {['ACME', 'VERTEX', 'STRATOS', 'NEXUS', 'ESTIN'].map((name) => (
                    <div
                      key={name}
                      className="px-3 py-1.5 rounded-md border border-border bg-muted/40 flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/70" />
                      <span>{name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card/60 backdrop-blur-sm p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-md bg-muted/60 border border-border flex items-center justify-center">
                  <Mail size={18} className="text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs font-medium text-foreground">Simple FS Architecture.</p>
                  <p className="text-[11px] text-muted-foreground">
                    No complex environment configs. Just load your keys using standard Node.js file system calls and start sending emails.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Sending / Reading / Observability / Templating */}
          <section className="grid lg:grid-cols-2 gap-10">
            {/* Sending */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                <Terminal size={11} /> Sending
              </div>
              <h2 className="text-base md:text-lg font-semibold">Simple FS Architecture.</h2>
              <p className="text-sm text-muted-foreground">
                No complex environment configurations. Just load your keys using standard Node.js file system calls and start sending emails.
              </p>
              <div className="rounded-xl border border-border bg-[#050508] text-xs font-mono text-muted-foreground overflow-hidden shadow-sm">
                <div className="flex items-center justify-between px-3 py-2 border-b border-border/60 bg-[#050508]/90">
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="w-2 h-2 rounded-full bg-emerald-400/80 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                    <span>send.js</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground/80">JS</span>
                </div>
                <pre className="px-3 py-3 overflow-x-auto">
{`const outmail = require("0utmailcore");
const fs = require("fs");

// 1. Load Credentials
const key = JSON.parse(fs.readFileSync("./api-key.json")).key;
const token = JSON.parse(fs.readFileSync("./token.json"));

// 2. Send HTML
await outmail.sendHtml(
  key,
  token,
  "boss@company.com",
  "Report",
  "<h1>Weekly Update</h1>"
);`}
                </pre>
                <div className="px-3 py-2 border-t border-border/60 text-[11px] text-emerald-400 bg-emerald-500/5 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Email Sent (id: 10492)
                </div>
              </div>
            </div>

            {/* Reading */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                <Code2 size={11} /> Reading
              </div>
              <h2 className="text-base md:text-lg font-semibold">Two-way Communication.</h2>
              <p className="text-sm text-muted-foreground">
                Don&apos;t just send—listen. Retrieve emails from your inbox programmatically to build bots, auto-replies, or internal tools.
              </p>
              <div className="rounded-xl border border-border bg-[#050508] text-xs font-mono text-muted-foreground overflow-hidden shadow-sm">
                <div className="flex items-center justify-between px-3 py-2 border-b border-border/60 bg-[#050508]/90">
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span className="w-2 h-2 rounded-full bg-sky-400/80 shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
                    <span>read.js</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground/80">JS</span>
                </div>
                <pre className="px-3 py-3 overflow-x-auto">
{`const outmail = require("0utmailcore");
const fs = require("fs");

// 1. Load Credentials
const key = JSON.parse(fs.readFileSync("./api-key.json")).key;
const token = JSON.parse(fs.readFileSync("./token.json"));

// 2. Read Inbox (Last 2 emails)
outmail.read(key, token, 2).then(console.log);`}
                </pre>
                <div className="px-3 py-2 border-t border-border/60 text-[11px] text-muted-foreground bg-muted/10">
{`[
  { "from": "stripe...", "subject": "Payment" },
  { "from": "github...", "subject": "CI/CD" }
]`}
                </div>
              </div>
            </div>
          </section>

          {/* Observability & Templating */}
          <section className="grid lg:grid-cols-2 gap-10">
            {/* Observability */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                <BarChart3 size={11} /> Observability
              </div>
              <h2 className="text-base md:text-lg font-semibold">Data you can trust.</h2>
              <p className="text-sm text-muted-foreground">
                We process events via WebSockets to give you live status updates. Know exactly when an email is delivered, opened, or clicked.
              </p>
              <div className="rounded-xl border border-border bg-card/60 p-4 flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Delivered</p>
                    <p className="text-lg font-semibold">99.9%</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Open Rate</p>
                    <p className="text-lg font-semibold">42.5%</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">New Event</p>
                    <p className="text-xs font-medium text-emerald-400">Clicked</p>
                  </div>
                </div>
                <div className="mt-2 h-20 rounded-md bg-muted/40 border border-border/60 overflow-hidden relative">
                  <div className="absolute inset-x-0 top-1/2 h-px bg-border/60" />
                  <div className="absolute inset-2 flex items-end gap-1">
                    {[10, 20, 40, 30, 50, 70, 60].map((h, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-t bg-emerald-400/70"
                        style={{ height: `${20 + h * 0.6}%` }}
                      />
                    ))}
                  </div>
                  <div className="absolute inset-x-2 bottom-1 flex justify-between text-[9px] text-muted-foreground">
                    <span>00:00</span>
                    <span>12:00</span>
                    <span>23:59</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Templating */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                <Code2 size={11} /> Templating
              </div>
              <h2 className="text-base md:text-lg font-semibold">Pre-Built Components.</h2>
              <p className="text-sm text-muted-foreground">
                Stop wrestling with HTML tables. Build your emails using pre-built components and let our engine handle legacy client compatibility.
              </p>
              <div className="rounded-xl border border-border bg-card/60 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-foreground">PREVIEW</p>
                  <span className="text-[10px] text-muted-foreground">Acme Corp</span>
                </div>
                <div className="rounded-lg border border-border bg-background/80 p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Weekly Update</span>
                    <span className="text-[10px] text-muted-foreground">Mar 12</span>
                  </div>
                  <p className="text-muted-foreground text-[11px]">
                    Here&apos;s a quick snapshot of what shipped this week across your product surface.
                  </p>
                  <button className="mt-2 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-foreground text-background text-[11px] font-medium">
                    Read Report <ArrowRight size={11} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Integration steps */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold tracking-[0.2em] uppercase text-muted-foreground">Integration</span>
              <span className="text-[11px] text-muted-foreground/80">Setup in &lt; 5 mins</span>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                { step: '01', title: 'Get API Keys', desc: 'Sign up and verify domain' },
                { step: '02', title: 'Install SDK', desc: 'npm, go get, pip, gem' },
                { step: '03', title: 'Deploy', desc: 'Push to production' },
              ].map(({ step, title, desc }) => (
                <div key={step} className="rounded-xl border border-border bg-card/60 p-4 flex flex-col gap-2">
                  <span className="text-[11px] font-mono text-muted-foreground">{step}</span>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Platform Features */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base md:text-lg font-semibold">Platform Features</h2>
                <p className="text-sm text-muted-foreground">FULL STACK EMAIL</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              {[
                { icon: Terminal, title: 'Playground', desc: 'Test API calls in a secure sandbox.' },
                { icon: ShieldCheck, title: 'SOC2 Compliant', desc: 'Enterprise grade security for your data.' },
                { icon: Users, title: 'Team Access', desc: 'RBAC built-in for engineering teams.' },
                { icon: Zap, title: 'Health Checks', desc: 'Automated monitoring of domain health.' },
                { icon: BarChart3, title: '90-Day Logs', desc: 'Searchable history of every message.' },
                { icon: Globe2, title: 'CSV Uploads', desc: 'Bulk sending via spreadsheet.' },
                { icon: Cpu, title: 'Dedicated IPs', desc: 'Isolate your reputation with a private IP.' },
                { icon: Code2, title: 'CLI Tool', desc: 'Manage templates from your terminal.' },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="rounded-xl border border-border bg-card/60 p-4 flex gap-3">
                  <div className="w-8 h-8 rounded-md bg-muted/60 border border-border flex items-center justify-center shrink-0">
                    <Icon size={14} className="text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Pricing */}
          <section className="space-y-4">
            <h2 className="text-base md:text-lg font-semibold">Pricing</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {[
                {
                  name: 'HOBBY',
                  price: '0 Da/mo',
                  emails: '3,000 emails/mo',
                  retention: '1 Day retention',
                  support: 'Community Support',
                  cta: 'Start Free',
                  highlight: false,
                },
                {
                  name: 'PRO',
                  price: '1000 Da/mo',
                  emails: '50,000 emails/mo',
                  retention: '30 Day retention',
                  support: 'Dedicated Support',
                  cta: 'Upgrade',
                  highlight: true,
                },
                {
                  name: 'ENTERPRISE',
                  price: 'Custom',
                  emails: 'Unlimited Volume',
                  retention: 'Dedicated IPs',
                  support: 'SSO & SAML',
                  cta: 'Contact Sales',
                  highlight: false,
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-xl border bg-card/60 p-4 flex flex-col gap-3 ${
                    plan.highlight ? 'border-emerald-500/70 shadow-[0_0_30px_rgba(52,211,153,0.25)] relative overflow-hidden' : 'border-border'
                  }`}
                >
                  {plan.highlight && (
                    <span className="absolute top-3 right-3 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-background font-semibold tracking-wide">
                      POPULAR
                    </span>
                  )}
                  <p className="text-[11px] font-mono text-muted-foreground">{plan.name}</p>
                  <p className="text-lg font-semibold">{plan.price}</p>
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p>{plan.emails}</p>
                    <p>{plan.retention}</p>
                    <p>{plan.support}</p>
                  </div>
                  <button
                    className={`mt-2 inline-flex items-center justify-center h-9 rounded-md text-xs font-semibold ${
                      plan.highlight
                        ? 'bg-emerald-500 text-background hover:bg-emerald-400'
                        : 'border border-border text-foreground hover:bg-accent'
                    } transition-colors`}
                  >
                    {plan.cta}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* CTA */}
          <section className="rounded-2xl border border-border bg-card/60 p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Ready to ship?</p>
              <p className="text-sm text-muted-foreground">
                Join the developers building the next generation of apps.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button className="inline-flex items-center justify-center h-9 px-4 rounded-md bg-foreground text-background text-xs font-semibold hover:bg-foreground/90 transition-colors">
                Get Started
              </button>
              <button className="inline-flex items-center justify-center h-9 px-4 rounded-md border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
                Read Docs
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/60 bg-background/90 backdrop-blur-sm mt-8">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 space-y-6 text-xs text-muted-foreground">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight">0utmail</span>
                <span className="px-1.5 py-0.5 text-[10px] rounded-full border border-border text-muted-foreground">
                  Designed for developers.
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-6">
              <div className="space-y-1">
                <p className="text-[10px] font-semibold text-foreground uppercase tracking-wide">Product</p>
                <button className="block hover:text-foreground">Features</button>
                <button className="block hover:text-foreground">Pricing</button>
                <button className="block hover:text-foreground">API</button>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-semibold text-foreground uppercase tracking-wide">Company</p>
                <button className="block hover:text-foreground">About</button>
                <button className="block hover:text-foreground">Blog</button>
                <button className="block hover:text-foreground">Careers</button>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-semibold text-foreground uppercase tracking-wide">Legal</p>
                <button className="block hover:text-foreground">Privacy</button>
                <button className="block hover:text-foreground">Terms</button>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-border/60 mt-4">
            <span>© 2026 ESTIN.</span>
            <span className="text-[10px] text-muted-foreground/80">v1.0 Public Beta</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

