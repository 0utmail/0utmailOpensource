import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, push, set } from 'firebase/database';
import {
    ArrowLeft, Workflow, Plus, Loader2,
    Sparkles, GitBranch, Send, Key, Users
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { MARKET_TEMPLATES } from '../data/marketTemplates';

// ─── Dot pattern (matches theme) ─────────────────────────────────────────────
const DotPattern = () => (
    <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.12) 1px, transparent 0)`,
            backgroundSize: '24px 24px',
        }}
    />
);

// ─── Feature pill ─────────────────────────────────────────────────────────────
const FeaturePill = ({ icon: Icon, label, color }) => (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${color}`}>
        <Icon size={12} strokeWidth={2} />
        {label}
    </span>
);

// ─── Template option ──────────────────────────────────────────────────────────
const TemplateCard = ({ name, description, selected, onClick }) => (
    <button
        type="button"
        onClick={onClick}
        className={`text-left p-3.5 rounded-lg border transition-all duration-150 w-full ${selected
            ? 'border-foreground bg-foreground/5 shadow-sm'
            : 'border-border bg-card/50 hover:border-muted-foreground/40 hover:bg-card/80'
            }`}
    >
        <p className="text-sm font-semibold text-foreground mb-0.5">{name}</p>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
    </button>
);

const TEMPLATES = [
    {
        id: 'blank',
        name: 'Blank canvas',
        description: 'Start from scratch with an empty canvas.',
    },
    {
        id: 'newsletter',
        name: 'Newsletter blast',
        description: 'Auth → Subject → HTML body → Audience → Send.',
    },
    {
        id: 'manual',
        name: 'Manual send',
        description: 'Auth → Subject → Body → Manual recipients → Send.',
    },
];

// Default node sets per template
const TEMPLATE_NODES = {
    blank: [],
    newsletter: [
        { id: 'auth-1', type: 'auth', position: { x: 50, y: 300 }, data: { label: 'Credentials', apiKey: '', googleToken: '' }, zIndex: 0, style: {} },
        { id: 'sub-1', type: 'subject', position: { x: 300, y: 150 }, data: { label: 'Subject', value: '' }, zIndex: 0, style: {} },
        { id: 'body-1', type: 'htmlBody', position: { x: 300, y: 270 }, data: { label: 'HTML Message', value: '' }, zIndex: 0, style: {} },
        { id: 'aud-1', type: 'audienceGroup', position: { x: 580, y: 400 }, data: { label: 'Subscribers' }, zIndex: 0, style: {} },
        { id: 'send-1', type: 'sendAction', position: { x: 820, y: 280 }, data: { label: 'Send Newsletter', sendMode: 'separate' }, zIndex: 0, style: {} },
    ],
    manual: [
        { id: 'auth-1', type: 'auth', position: { x: 50, y: 240 }, data: { label: 'Credentials', apiKey: '', googleToken: '' }, zIndex: 0, style: {} },
        { id: 'sub-1', type: 'subject', position: { x: 290, y: 120 }, data: { label: 'Subject', value: '' }, zIndex: 0, style: {} },
        { id: 'body-1', type: 'body', position: { x: 290, y: 240 }, data: { label: 'Body', value: '' }, zIndex: 0, style: {} },
        { id: 'aud-1', type: 'audienceManual', position: { x: 290, y: 380 }, data: { label: 'Recipients', value: '' }, zIndex: 0, style: {} },
        { id: 'send-1', type: 'sendAction', position: { x: 580, y: 260 }, data: { label: 'Send Email', sendMode: 'separate' }, zIndex: 0, style: {} },
    ],
};

const TEMPLATE_EDGES = {
    blank: [],
    newsletter: [
        { id: 'e1', source: 'auth-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 }, animated: false },
        { id: 'e2', source: 'sub-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 }, animated: false },
        { id: 'e3', source: 'body-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 }, animated: false },
        { id: 'e4', source: 'aud-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 }, animated: false },
    ],
    manual: [
        { id: 'e1', source: 'auth-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 }, animated: false },
        { id: 'e2', source: 'sub-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 }, animated: false },
        { id: 'e3', source: 'body-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 }, animated: false },
        { id: 'e4', source: 'aud-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 }, animated: false },
    ],
};

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function NewWorkflow() {
    const location = useLocation();
    const navigate = useNavigate();
    const { userData } = useAuth();

    // Check if we arrived here from a marketplace template
    const marketTemplateId = location.state?.templateId;
    const marketTemplate = MARKET_TEMPLATES.find(t => t.id === marketTemplateId);

    const [name, setName] = useState(marketTemplate?.name || '');
    const [description, setDescription] = useState(marketTemplate?.description || '');
    const [selectedTemplate, setSelectedTemplate] = useState(marketTemplateId ? 'market' : 'blank');
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');

    // Recursively remove undefined values from an object (Firebase rejects undefined)
    const cleanObject = (obj) => {
        if (obj === null || typeof obj !== 'object') return obj;
        if (Array.isArray(obj)) return obj.map(cleanObject);
        const cleaned = {};
        Object.keys(obj).forEach(key => {
            const val = obj[key];
            if (val !== undefined) cleaned[key] = cleanObject(val);
        });
        return cleaned;
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!name.trim()) { setError('Please enter a workflow name.'); return; }
        if (!userData?.apiKey) { setError('Not authenticated.'); return; }

        setIsCreating(true);
        setError('');

        try {
            let nodes = [];
            let edges = [];

            if (selectedTemplate === 'market' && marketTemplate) {
                nodes = marketTemplate.workflowData.nodes;
                edges = marketTemplate.workflowData.edges;
            } else {
                nodes = TEMPLATE_NODES[selectedTemplate] || [];
                edges = TEMPLATE_EDGES[selectedTemplate] || [];
            }

            const workflowData = {
                name: name.trim(),
                description: description.trim(),
                nodes,
                edges,
                nodeCount: nodes.filter(n => n.type !== 'highlight').length,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            const workflowsRef = ref(db, `workflows/${userData.apiKey}`);
            const newRef = push(workflowsRef);
            await set(newRef, cleanObject(workflowData));

            // Redirect to editor with the new workflow ID
            navigate(`/editor/${newRef.key}`, { replace: true });
        } catch (err) {
            setError('Failed to create workflow. Please try again.');
            setIsCreating(false);
        }
    };

    return (
        <div className="relative flex flex-col min-h-screen bg-background text-foreground overflow-hidden">
            <DotPattern />

            {/* ─── Header ──────────────────────────────────────────────────────── */}
            <header className="relative z-10 h-14 min-h-[52px] bg-background/80 backdrop-blur-md border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
                <div className="flex items-center gap-3">
                    <Link
                        to="/workflows"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <div className="h-4 w-px bg-border" />
                    <div className="flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1">
                        <Workflow size={13} className="text-muted-foreground" strokeWidth={2} />
                        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider hidden sm:block">New Workflow</span>
                    </div>
                </div>
            </header>

            {/* ─── Body ────────────────────────────────────────────────────────── */}
            <div className="relative z-10 flex-1 flex items-start justify-center px-4 py-10 md:py-16">
                <div className="w-full max-w-2xl">

                    {/* Title block */}
                    <div className="mb-8">
                        <div className="flex items-center gap-2 mb-3">
                            <div className="w-9 h-9 rounded-md bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                                <Sparkles size={16} className="text-indigo-400" strokeWidth={2} />
                            </div>
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">New Workflow</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-semibold text-foreground tracking-tight mb-2">
                            Create a workflow
                        </h1>
                        <p className="text-sm text-muted-foreground max-w-md">
                            Design your email automation canvas. You can add and connect nodes after creation.
                        </p>
                        <div className="flex flex-wrap gap-2 mt-4">
                            <FeaturePill icon={GitBranch} label="Visual canvas" color="bg-indigo-500/10 text-indigo-400 border-indigo-500/20" />
                            <FeaturePill icon={Key} label="Auth nodes" color="bg-red-500/10 text-red-400 border-red-500/20" />
                            <FeaturePill icon={Users} label="Audience groups" color="bg-cyan-500/10 text-cyan-400 border-cyan-500/20" />
                            <FeaturePill icon={Send} label="Send actions" color="bg-blue-500/10 text-blue-400 border-blue-500/20" />
                        </div>
                    </div>

                    {/* Form card */}
                    <form onSubmit={handleCreate}>
                        <div className="rounded-xl border border-border bg-card/50 backdrop-blur-sm shadow-sm overflow-hidden">

                            {/* Form fields */}
                            <div className="p-6 space-y-5">
                                <div>
                                    <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase tracking-wider">
                                        Workflow Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        autoFocus
                                        type="text"
                                        value={name}
                                        onChange={e => { setName(e.target.value); setError(''); }}
                                        placeholder="e.g. Monthly Newsletter, Welcome Sequence…"
                                        className="w-full bg-background border border-border rounded-md px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring transition-colors"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase tracking-wider">
                                        Description <span className="text-muted-foreground/50 normal-case font-normal">(optional)</span>
                                    </label>
                                    <textarea
                                        value={description}
                                        onChange={e => setDescription(e.target.value)}
                                        placeholder="Describe what this workflow does…"
                                        rows={3}
                                        className="w-full bg-background border border-border rounded-md px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none transition-colors"
                                    />
                                </div>

                                {/* Template Selection */}
                                <div className="space-y-3">
                                    <label className="block text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                                        {selectedTemplate === 'market' ? 'Selected Marketplace Template' : 'Choose a starting point'}
                                    </label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {selectedTemplate === 'market' && marketTemplate ? (
                                            <div className="sm:col-span-2">
                                                <div className="p-4 rounded-xl border border-indigo-500/50 bg-indigo-500/5 flex items-center gap-4">
                                                    <img src={marketTemplate.logo} className="w-10 h-10 rounded-lg bg-card p-1 border border-border" alt="" />
                                                    <div>
                                                        <p className="text-sm font-bold text-foreground">{marketTemplate.name}</p>
                                                        <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">Marketplace Item</p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedTemplate('blank')}
                                                        className="ml-auto text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
                                                    >
                                                        Change
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            TEMPLATES.map(t => (
                                                <TemplateCard
                                                    key={t.id}
                                                    name={t.name}
                                                    description={t.description}
                                                    selected={selectedTemplate === t.id}
                                                    onClick={() => setSelectedTemplate(t.id)}
                                                />
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-border" />

                        {/* Footer actions */}
                        <div className="px-6 py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-muted/20">
                            {error ? (
                                <p className="text-xs text-red-400">{error}</p>
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    You'll be taken directly to the canvas editor.
                                </p>
                            )}
                            <div className="flex gap-2 sm:ml-auto">
                                <Link
                                    to="/workflows"
                                    className="h-9 px-4 text-sm font-medium rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-accent transition-colors flex items-center justify-center"
                                >
                                    Cancel
                                </Link>
                                <button
                                    type="submit"
                                    disabled={isCreating || !name.trim()}
                                    className="h-9 px-5 text-sm font-semibold rounded-md bg-foreground text-background hover:bg-foreground/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isCreating
                                        ? <><Loader2 size={14} className="animate-spin" /> Creating…</>
                                        : <><Plus size={14} strokeWidth={2.5} /> Create workflow</>
                                    }
                                </button>
                            </div>
                        </div>

                    </form>
                </div>
            </div>
        </div>
    );
}

