import React, { useState } from 'react';
import {
  Terminal, Server, Database, Lock, Layout, GitBranch,
  Users, Cloud, ArrowRight, Layers, Box, Code,
  Cpu, Globe, Shield, FileText, Video, Grid, Zap,
  Calendar, CheckCircle, AlertTriangle, Target, Mail, Send,
  Play, FileSpreadsheet, BarChart3, ChevronRight, Hexagon,
  Copy, Check, FileJson, PieChart, Activity, Command, CreditCard, MousePointer2
} from 'lucide-react';

// --- Visual Assets & Icons ---

const DotPattern = () => {
  return (
    <div className="fixed inset-0 z-[-1] h-full w-full bg-[#131010] pointer-events-none">
      <div className="absolute h-full w-full bg-[radial-gradient(#B7B1B1_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20"></div>
    </div>
  );
};

const CompanyLogo = ({ name, img }) => (
  <div className="flex items-center gap-2 opacity-40 hover:opacity-100 transition-opacity cursor-default px-6">
    {img ? (<>
      <img src={img} alt={`${name} logo`} className="w-6 h-6 object-contain" />
      <span className="font-bold text-xs tracking-tight font-mono">{name}</span>
      </>
    ) : (
      <div className="flex items-center gap-2">
        <Hexagon className="w-4 h-4 fill-current" />
        <span className="font-bold text-xs tracking-tight font-mono">{name}</span>
      </div>
    )}
  </div>
);

// --- System Diagram ---

const SystemDiagram = () => {
  return (
    <div className="w-full h-full border-t md:border-t-0 md:border-l border-[#B7B1B1]/20 bg-[#131010] p-8 md:p-12 flex items-center justify-center relative overflow-hidden group min-h-[300px] md:min-h-full">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>

      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 w-full max-w-lg">
        {/* Node 1: Client */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 md:w-14 md:h-14 bg-[#F2EDED]/10 border border-[#F2EDED] rounded-sm flex items-center justify-center shadow-[0_0_15px_-5px_#F2EDED]">
            <Code className="w-5 h-5 md:w-6 md:h-6 text-[#F2EDED]" />
          </div>
          <div className="text-center">
            <div className="text-[10px] md:text-xs font-bold text-[#F2EDED] font-mono">APP</div>
          </div>
        </div>

        {/* Connector */}
        <div className="hidden md:flex flex-1 h-px bg-[#B7B1B1]/30 relative items-center justify-center">
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-2 bg-[#131010] text-[10px] font-mono text-[#B7B1B1]">JSON</div>
           <ArrowRight className="absolute right-0 -top-2 w-4 h-4 text-[#B7B1B1]" />
        </div>
        <ArrowRight className="md:hidden w-5 h-5 text-[#B7B1B1] rotate-90" />

        {/* Node 2: 0utmail Core */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 md:w-16 md:h-16 bg-[#F2EDED] border border-[#B7B1B1] rounded-sm flex items-center justify-center relative shadow-xl">
            <Zap className="w-6 h-6 md:w-8 md:h-8 text-[#131010] fill-current" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#131010] rounded-full animate-pulse border border-[#F2EDED]"></div>
          </div>
          <div className="text-center">
            <div className="text-[10px] md:text-xs font-bold text-[#F2EDED] font-mono">API</div>
          </div>
        </div>

         {/* Connector */}
        <div className="hidden md:flex flex-1 h-px bg-[#B7B1B1]/30 relative">
           <ArrowRight className="absolute right-0 -top-2 w-4 h-4 text-[#B7B1B1]" />
        </div>
        <ArrowRight className="md:hidden w-5 h-5 text-[#B7B1B1] rotate-90" />

        {/* Node 3: Delivery */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 p-2 border border-[#B7B1B1]/30 bg-[#F2EDED]/5 rounded-sm w-28 md:w-32">
            <Mail className="w-3 h-3 md:w-4 md:h-4 text-[#B7B1B1]" />
            <div className="text-[10px] font-mono text-[#F2EDED]">Inbox</div>
          </div>
          <div className="flex items-center gap-2 p-2 border border-[#B7B1B1]/30 bg-[#F2EDED]/5 rounded-sm w-28 md:w-32">
            <BarChart3 className="w-3 h-3 md:w-4 md:h-4 text-[#B7B1B1]" />
            <div className="text-[10px] font-mono text-[#F2EDED]">Analytics</div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Detailed UI Components ---

const CodeWindow = () => (
  <div className="w-full h-full bg-[#0A0909] border-t md:border-t-0 md:border-l border-b border-[#B7B1B1]/20 relative overflow-hidden flex flex-col group min-h-[300px]">
    <div className="absolute top-0 right-0 p-2 opacity-50 font-mono text-[10px] text-[#B7B1B1]">TSX</div>
    <div className="p-6 font-mono text-xs text-[#B7B1B1] leading-loose">
      <div><span className="text-purple-400">import</span> {'{'} send {'}'} <span className="text-purple-400">from</span> <span className="text-green-400">'@0utmail'</span>;</div>
      <div className="mt-2"><span className="text-purple-400">await</span> send({'{'}</div>
      <div className="pl-4"><span className="text-blue-300">to</span>: <span className="text-green-400">'dev@local'</span>,</div>
      <div className="pl-4"><span className="text-blue-300">template</span>: <span className="text-green-400">'welcome'</span>,</div>
      <div className="pl-4"><span className="text-blue-300">data</span>: {'{'} <span className="text-orange-300">name</span>: <span className="text-green-400">'Alex'</span> {'}'}</div>
      <div>{'}'});</div>

      {/* Console Output Simulation */}
      <div className="mt-6 border-t border-[#B7B1B1]/10 pt-4 space-y-2">
        <div className="flex items-center gap-2 text-green-500 bg-green-500/5 w-fit px-2 py-1 rounded">
            <CheckCircle className="w-3 h-3" />
            <span>200 OK (45ms)</span>
        </div>
        <div className="flex items-center gap-2 text-[#B7B1B1] w-fit px-2 py-1 rounded opacity-60">
            <Terminal className="w-3 h-3" />
            <span>Batch queue: 100% processed</span>
        </div>
      </div>
    </div>
  </div>
);

const TemplatingVisual = () => (
    <div className="w-full h-full bg-[#0A0909] border-t md:border-t-0 md:border-l border-b border-[#B7B1B1]/20 relative flex items-center justify-center p-8 min-h-[350px]">
        {/* Abstract Email Client Window */}
        <div className="w-full h-full bg-[#131010] border border-[#B7B1B1]/20 rounded-sm shadow-2xl overflow-hidden flex flex-col hover:-translate-y-1 transition-transform duration-500">
            {/* Header */}
            <div className="bg-[#1A1818] p-3 border-b border-[#B7B1B1]/10 flex items-center gap-2">
                <div className="flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-[#B7B1B1]/20"></div>
                    <div className="w-2 h-2 rounded-full bg-[#B7B1B1]/20"></div>
                </div>
                <div className="ml-auto text-[8px] font-mono text-[#B7B1B1]/50">PREVIEW</div>
            </div>
            {/* Email Body */}
            <div className="p-5 flex flex-col h-full bg-[#131010]">
                {/* Logo Area */}
                <div className="flex items-center gap-2 mb-6 opacity-80">
                    <Hexagon className="w-4 h-4 text-[#F2EDED] fill-current" />
                    <div className="text-[10px] font-bold text-[#F2EDED]">Acme Corp</div>
                </div>

                {/* Content */}
                <div className="space-y-3 mb-6">
                    <div className="text-sm font-bold text-[#F2EDED]">Welcome, Alex!</div>
                    <div className="space-y-1.5">
                        <div className="h-1.5 w-full bg-[#B7B1B1]/20 rounded-full"></div>
                        <div className="h-1.5 w-5/6 bg-[#B7B1B1]/20 rounded-full"></div>
                        <div className="h-1.5 w-4/6 bg-[#B7B1B1]/20 rounded-full"></div>
                    </div>
                </div>

                {/* Button */}
                <div className="mt-auto pt-4 border-t border-[#B7B1B1]/10">
                    <div className="w-full py-2 bg-[#F2EDED] rounded-sm flex items-center justify-center gap-2">
                        <span className="text-[10px] font-bold text-[#131010]">Confirm Email</span>
                        <ArrowRight className="w-3 h-3 text-[#131010]" />
                    </div>
                </div>
            </div>
        </div>
    </div>
);

const ObservabilityVisual = () => (
    <div className="w-full h-full bg-[#0A0909] border-t md:border-t-0 md:border-l border-b border-[#B7B1B1]/20 p-8 flex flex-col justify-end min-h-[350px] relative overflow-hidden">
        {/* Stats Overlay */}
        <div className="absolute top-6 left-6 flex gap-4">
            <div>
                <div className="text-[10px] font-mono text-[#B7B1B1] uppercase mb-1">Delivered</div>
                <div className="text-xl font-bold text-[#F2EDED]">99.9%</div>
            </div>
            <div>
                <div className="text-[10px] font-mono text-[#B7B1B1] uppercase mb-1">Open Rate</div>
                <div className="text-xl font-bold text-[#F2EDED]">42.5%</div>
            </div>
        </div>

        {/* Floating Tooltip */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 bg-[#1A1818] border border-[#B7B1B1]/20 p-2 rounded-sm shadow-xl z-10 flex items-center gap-2 animate-bounce">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-[10px] font-mono text-[#F2EDED]">New Event: Clicked</span>
        </div>

        {/* Chart Bars */}
        <div className="flex gap-1.5 items-end h-40 px-2 pb-0 border-b border-[#B7B1B1]/20">
            {[40, 65, 45, 80, 55, 90, 70, 85, 60, 95, 75, 50, 65, 85, 45].map((h, i) => (
                <div key={i} className="flex-1 bg-[#B7B1B1] hover:bg-green-400 transition-colors duration-300 relative group" style={{ height: `${h}%`, borderRadius: '4px' }}>
                </div>
            ))}
        </div>

        {/* X Axis */}
        <div className="flex justify-between mt-2 text-[10px] font-mono text-[#B7B1B1]/50">
            <span>00:00</span>
            <span>12:00</span>
            <span>23:59</span>
        </div>
    </div>
);

const FeatureRow = ({ title, subtitle, desc, visual, align = "left", icon: Icon }) => (
    <div className="grid md:grid-cols-2 border-b border-[#B7B1B1]/20">
        <div className={`p-6 md:p-16 flex flex-col justify-center ${align === 'right' ? 'md:order-2 md:border-l border-[#B7B1B1]/20' : 'md:order-1 md:border-r border-[#B7B1B1]/20'}`}>
            <div className="flex items-center gap-2 mb-6">
                <div className="w-8 h-8 flex items-center justify-center bg-[#F2EDED]/10 border border-[#B7B1B1]/20 rounded-sm">
                     <Icon className="w-4 h-4 text-[#F2EDED]" />
                </div>
                <span className="text-xs font-bold text-[#B7B1B1] font-mono uppercase tracking-wider">{subtitle}</span>
            </div>
            <h3 className="text-2xl md:text-3xl font-bold mb-4 text-[#F2EDED]">{title}</h3>
            <p className="text-[#B7B1B1] leading-relaxed mb-8 max-w-md">{desc}</p>
        </div>
        <div className={`relative overflow-hidden bg-[#0F0E0E] flex items-center justify-center ${align === 'right' ? 'md:order-1' : 'md:order-2'}`}>
            {visual}
        </div>
    </div>
);

const BentoCard = ({ title, desc, icon: Icon, className = "" }) => (
  <div className={`p-6 bg-[#131010] border-b md:border-r border-[#B7B1B1]/20 hover:bg-[#1A1818] transition-colors group flex flex-col justify-between h-48 md:h-64 ${className}`}>
    <div>
        <div className="w-8 h-8 rounded-sm flex items-center justify-center mb-4 bg-[#F2EDED]/5 text-[#F2EDED] group-hover:scale-110 transition-transform duration-300">
            <Icon className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-bold text-[#F2EDED] mb-2">{title}</h3>
        <p className="text-xs text-[#B7B1B1] leading-relaxed group-hover:text-[#F2EDED] transition-colors">{desc}</p>
    </div>
    <div className="w-full h-px bg-[#B7B1B1]/10 mt-4 group-hover:bg-[#F2EDED]/30 transition-colors"></div>
  </div>
);

export default function LandingPage() {
  const [copied, setCopied] = useState(false);
  const copyCommand = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen font-sans text-[#F2EDED] bg-[#131010] selection:bg-[#B7B1B1] selection:text-[#131010] overflow-x-hidden">
      {/* Visual Background */}
      <DotPattern />

      {/* Navbar */}
      <nav className="fixed w-full z-50 bg-[#131010]/90 backdrop-blur-md border-b border-[#B7B1B1]/20">
        <div className="max-w-[1400px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer">
            <div className="w-5 h-5 bg-[#F2EDED] flex items-center justify-center rounded-[2px]">
              <img src="https://0.email/white-icon.svg" alt="0utmail logo" className="w-3 h-3 object-contain brightness-0" />
            </div>
            <span className="font-bold text-sm tracking-tight">0utmail</span>
            <span className="hidden sm:block px-1.5 py-0.5 rounded text-[9px] font-mono bg-[#222] text-[#B7B1B1] border border-[#B7B1B1]/20 ml-2">BETA</span>
          </div>
          <div className="hidden md:flex gap-8 text-[13px] font-medium text-[#B7B1B1]">
            <a href="#" className="hover:text-[#F2EDED] transition-colors">Features</a>
            <a href="#" className="hover:text-[#F2EDED] transition-colors">Pricing</a>
            <a href="#" className="hover:text-[#F2EDED] transition-colors">Docs</a>
          </div>
          <div className="flex gap-3 items-center">
            <button className="hidden sm:block text-[13px] text-[#B7B1B1] hover:text-[#F2EDED] transition-colors">Log In</button>
            <button className="bg-[#F2EDED] text-[#131010] text-[12px] font-bold px-3 py-1.5 rounded-[2px] hover:bg-[#B7B1B1] transition-colors">
              Get API Key
            </button>
          </div>
        </div>
      </nav>

      <div className="pt-14 max-w-[1400px] mx-auto border-x border-[#B7B1B1]/20 bg-[#131010]">

        {/* Hero Section */}
        <div className="grid md:grid-cols-2 min-h-[550px] border-b border-[#B7B1B1]/20">
            {/* Left Content */}
            <div className="p-6 md:p-16 flex flex-col justify-center relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 w-fit rounded-full bg-[#F2EDED]/5 border border-[#B7B1B1]/20 text-[10px] font-mono text-[#B7B1B1] mb-8">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    v1.0 Public Beta is Live
                </div>
                <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6 tracking-tight">
                    Email infra for <br/>
                    <span className="text-[#B7B1B1]">developers.</span>
                </h1>
                <p className="text-[#B7B1B1] text-lg mb-8 max-w-md leading-relaxed">
                     The best API to reach your users. Design with React, manage templates with Excel, and test in our live playground.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 items-start">
                    <button className="w-full sm:w-auto h-10 px-6 bg-[#F2EDED] text-[#131010] text-sm font-bold rounded-[2px] flex items-center justify-center gap-2 hover:bg-[#B7B1B1] transition-colors">
                        <Terminal className="w-4 h-4" />
                        Start Building
                    </button>
                    <div
                        onClick={copyCommand}
                        className="w-full sm:w-auto h-10 cursor-pointer px-4 bg-transparent border border-[#B7B1B1]/30 text-[#B7B1B1] font-mono text-xs rounded-[2px] hover:border-[#F2EDED] hover:text-[#F2EDED] transition-all flex items-center justify-center sm:justify-start gap-3 group">
                        <span className="text-[#F2EDED]">$</span>
                        <span>npm install 0utmail</span>
                        {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3 opacity-50 group-hover:opacity-100" />}
                    </div>
                </div>
            </div>

            {/* Right Visual */}
            <div className="relative">
                <SystemDiagram />
            </div>
        </div>

        {/* Logo Strip */}
        <div className="border-b border-[#B7B1B1]/20 bg-[#131010] py-8 overflow-hidden relative">
            <div className="flex justify-around items-center grayscale opacity-50 flex-wrap gap-y-8 px-6">
                <CompanyLogo name="ACME" />
                <CompanyLogo name="VERTEX" />
                <CompanyLogo name="STRATOS" />
                <CompanyLogo name="NEXUS" />
                <CompanyLogo name="ESTIN" />
            </div>
        </div>

        {/* Feature Rows */}
        <div className="bg-[#131010]">
             <FeatureRow
                align="left"
                icon={Code}
                subtitle="Developer Experience"
                title="Type-safe by default."
                desc="Why guess? Our SDK provides full TypeScript definitions for every request and response. Catch errors in your IDE, not in production."
                visual={<CodeWindow />}
            />
             <FeatureRow
                align="right"
                icon={BarChart3}
                subtitle="Observability"
                title="Data you can trust."
                desc="We process events via WebSockets to give you live status updates. Know exactly when an email is delivered, opened, or clicked."
                visual={<ObservabilityVisual />}
            />
             <FeatureRow
                align="left"
                icon={Layout}
                subtitle="Templating"
                title="Pre-Built Components."
                desc="Stop wrestling with HTML tables. Build your emails using pre-built components and let our engine handle the legacy client rendering compatibility."
                visual={<TemplatingVisual />}
            />
        </div>

        {/* Integration - Tight Grid */}
        <div className="border-b border-[#B7B1B1]/20 bg-[#131010]">
            <div className="grid md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#B7B1B1]/20">
                <div className="p-8 flex flex-col items-center text-center justify-center bg-[#F2EDED] text-[#131010]">
                    <GitBranch className="w-8 h-8 mb-4" />
                    <h3 className="text-xl font-bold mb-2">Integration</h3>
                    <p className="text-sm opacity-80">Setup in &lt; 5 mins</p>
                </div>
                {[
                    { step: "01", title: "Get API Keys", desc: "Sign up and verify domain" },
                    { step: "02", title: "Install SDK", desc: "npm, go get, pip, gem" },
                    { step: "03", title: "Deploy", desc: "Push to production" },
                ].map((s, i) => (
                    <div key={i} className="p-8 hover:bg-[#1A1818] transition-colors group">
                        <div className="text-[10px] font-mono text-[#B7B1B1] mb-4 border border-[#B7B1B1]/20 w-fit px-2 py-1 rounded group-hover:border-[#F2EDED] transition-colors">{s.step}</div>
                        <h4 className="text-lg font-bold text-[#F2EDED] mb-1">{s.title}</h4>
                        <p className="text-xs text-[#B7B1B1]">{s.desc}</p>
                    </div>
                ))}
            </div>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 bg-[#131010]">
            <div className="col-span-1 md:col-span-3 lg:col-span-4 p-8 border-b border-[#B7B1B1]/20 flex items-center justify-between">
                <h2 className="text-xl font-bold">Platform Features</h2>
                <div className="text-xs font-mono text-[#B7B1B1]">FULL STACK EMAIL</div>
            </div>

            <BentoCard icon={Play} title="Playground" desc="Test API calls in a secure sandbox." />
            <BentoCard icon={Lock} title="SOC2 Compliant" desc="Enterprise grade security for your data." />
            <BentoCard icon={Users} title="Team Access" desc="RBAC built-in for engineering teams." />
            <BentoCard icon={Activity} title="Health Checks" desc="Automated monitoring of domain health." />
            <BentoCard icon={Database} title="90-Day Logs" desc="Searchable history of every message." />
            <BentoCard icon={FileSpreadsheet} title="CSV Uploads" desc="Bulk sending via spreadsheet." />
            <BentoCard icon={Globe} title="Dedicated IPs" desc="Isolate your reputation with a private IP." />
            <BentoCard icon={Command} title="CLI Tool" desc="Manage templates from your terminal." />
        </div>

        {/* Pricing */}
        <div className="border-b border-[#B7B1B1]/20 bg-[#131010]">
             <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#B7B1B1]/20">
                {/* Hobby */}
                <div className="p-8 md:p-10 flex flex-col h-full hover:bg-[#1A1818] transition-colors">
                    <div className="text-xs font-mono text-[#B7B1B1] mb-4">HOBBY</div>
                    <div className="text-3xl font-bold text-[#F2EDED] mb-6">0 Da<span className="text-sm text-[#B7B1B1] font-normal">/mo</span></div>
                    <ul className="space-y-3 mb-8 flex-1">
                        <li className="flex gap-2 text-xs text-[#B7B1B1]"><Check className="w-3 h-3 text-[#F2EDED]" /> 3,000 emails/mo</li>
                        <li className="flex gap-2 text-xs text-[#B7B1B1]"><Check className="w-3 h-3 text-[#F2EDED]" /> 1 Day retention</li>
                        <li className="flex gap-2 text-xs text-[#B7B1B1]"><Check className="w-3 h-3 text-[#F2EDED]" /> Community Support</li>
                    </ul>
                    <button className="w-full py-2 border border-[#B7B1B1]/30 text-xs font-bold text-[#F2EDED] hover:bg-[#F2EDED] hover:text-[#131010] transition-colors">Start Free</button>
                </div>

                {/* Pro */}
                <div className="p-8 md:p-10 flex flex-col h-full bg-[#1A1818] relative">
                    <div className="absolute top-0 inset-x-0 h-1 bg-[#F2EDED]"></div>
                    <div className="text-xs font-mono text-[#F2EDED] mb-4 flex justify-between">
                        <span>PRO</span>
                        <span className="text-[10px] bg-[#F2EDED] text-[#131010] px-1.5 rounded">POPULAR</span>
                    </div>
                    <div className="text-3xl font-bold text-[#F2EDED] mb-6">1000 Da<span className="text-sm text-[#B7B1B1] font-normal">/mo</span></div>
                    <ul className="space-y-3 mb-8 flex-1">
                        <li className="flex gap-2 text-xs text-[#F2EDED]"><Check className="w-3 h-3 text-[#F2EDED]" /> 50,000 emails/mo</li>
                        <li className="flex gap-2 text-xs text-[#F2EDED]"><Check className="w-3 h-3 text-[#F2EDED]" /> 30 Day retention</li>
                        <li className="flex gap-2 text-xs text-[#F2EDED]"><Check className="w-3 h-3 text-[#F2EDED]" /> Dedicated Support</li>
                    </ul>
                    <button className="w-full py-2 bg-[#F2EDED] text-[#131010] text-xs font-bold hover:bg-[#B7B1B1] transition-colors">Upgrade</button>
                </div>

                {/* Enterprise */}
                <div className="p-8 md:p-10 flex flex-col h-full hover:bg-[#1A1818] transition-colors">
                    <div className="text-xs font-mono text-[#B7B1B1] mb-4">ENTERPRISE</div>
                    <div className="text-3xl font-bold text-[#F2EDED] mb-6">Custom</div>
                    <ul className="space-y-3 mb-8 flex-1">
                        <li className="flex gap-2 text-xs text-[#B7B1B1]"><Check className="w-3 h-3 text-[#F2EDED]" /> Unlimited Volume</li>
                        <li className="flex gap-2 text-xs text-[#B7B1B1]"><Check className="w-3 h-3 text-[#F2EDED]" /> Dedicated IPs</li>
                        <li className="flex gap-2 text-xs text-[#B7B1B1]"><Check className="w-3 h-3 text-[#F2EDED]" /> SSO & SAML</li>
                    </ul>
                    <button className="w-full py-2 border border-[#B7B1B1]/30 text-xs font-bold text-[#F2EDED] hover:bg-[#F2EDED] hover:text-[#131010] transition-colors">Contact Sales</button>
                </div>
             </div>
        </div>

        {/* Final CTA */}
        <div className="p-12 md:p-24 text-center bg-[#131010] relative overflow-hidden">
             <div className="relative z-10 max-w-2xl mx-auto">
                 <h2 className="text-3xl font-bold mb-4 text-[#F2EDED]">Ready to ship?</h2>
                 <p className="text-[#B7B1B1] mb-8">Join the developers building the next generation of apps.</p>
                 <div className="flex justify-center gap-4">
                     <button className="px-6 py-2 bg-[#F2EDED] text-[#131010] text-sm font-bold rounded-[2px] hover:bg-[#B7B1B1]">Get Started</button>
                     <button className="px-6 py-2 border border-[#B7B1B1]/30 text-[#F2EDED] text-sm font-bold rounded-[2px] hover:border-[#F2EDED]">Read Docs</button>
                 </div>
             </div>
        </div>

      </div>

      {/* Footer */}
      <footer className="border-t border-[#B7B1B1]/20 bg-[#131010] text-[#B7B1B1] text-xs">
         <div className="max-w-[1400px] mx-auto border-x border-[#B7B1B1]/20 grid grid-cols-2 md:grid-cols-4 divide-x divide-[#B7B1B1]/20">
             <div className="p-8 col-span-2 md:col-span-1">
                <div className="flex items-center gap-2 mb-4 text-[#F2EDED]">
                    <Hexagon className="w-4 h-4" />
                    <span className="font-bold">0utmail</span>
                </div>
                <p>Designed for developers.</p>
             </div>
             <div className="p-8 flex flex-col gap-2">
                 <span className="font-bold text-[#F2EDED] mb-2">Product</span>
                 <a href="#" className="hover:text-[#F2EDED]">Features</a>
                 <a href="#" className="hover:text-[#F2EDED]">Pricing</a>
                 <a href="#" className="hover:text-[#F2EDED]">API</a>
             </div>
             <div className="p-8 flex flex-col gap-2">
                 <span className="font-bold text-[#F2EDED] mb-2">Company</span>
                 <a href="#" className="hover:text-[#F2EDED]">About</a>
                 <a href="#" className="hover:text-[#F2EDED]">Blog</a>
                 <a href="#" className="hover:text-[#F2EDED]">Careers</a>
             </div>
             <div className="p-8 flex flex-col gap-2">
                 <span className="font-bold text-[#F2EDED] mb-2">Legal</span>
                 <a href="#" className="hover:text-[#F2EDED]">Privacy</a>
                 <a href="#" className="hover:text-[#F2EDED]">Terms</a>
                 <span className="mt-4 opacity-50">© 2026 ESTIN.</span>
             </div>
         </div>
      </footer>
    </div>
  );
}

