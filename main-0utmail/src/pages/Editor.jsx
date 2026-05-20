import React, { useState, useCallback, useRef, useEffect } from 'react';
import ReactFlow, {
    ReactFlowProvider,
    addEdge,
    useNodesState,
    useEdgesState,
    Background,
    Handle,
    Position,
    Controls,
    useReactFlow,
    NodeResizer
} from 'reactflow';
import 'reactflow/dist/style.css';
import {
    FileSpreadsheet, Users, Type, FileCode, Send,
    Settings2, Trash2, X, Play,
    ChevronLeft, Layers, Key, Braces,
    ArrowLeft, Copy, UserPlus, UsersRound, Pencil,
    CheckCircle2, AlertCircle, Square, Save, Loader2,
    Workflow as WorkflowIcon, UserCog
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, set, push, get } from 'firebase/database';
import { getSavedApiKey, getSavedGoogleToken } from '../lib/savedCredentials';

// ─── Dot pattern (matches Home/Workflows) ────────────────────────────────────
const DotPattern = () => (
    <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
        style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
            backgroundSize: '24px 24px',
        }}
    />
);

// --- 1. Custom Handles & Node Toolbars ---
const HandleDot = ({ type, position, className }) => (
    <Handle
        type={type}
        position={position}
        className={`!w-2 !h-2 !border-0 !bg-muted-foreground/40 transition-all hover:scale-[1.8] hover:!bg-sky-400 hover:!ring-4 hover:!ring-sky-400/20 z-50 ${className}`}
    />
);

const NodeActionButtons = ({ id }) => {
    const { setNodes, setEdges, getNode } = useReactFlow();

    const onEdit = (e) => {
        e.stopPropagation();
        setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === id })));
    };

    const onDuplicate = (e) => {
        e.stopPropagation();
        const node = getNode(id);
        const newNode = {
            ...node,
            id: `node_${Math.random().toString(36).substr(2, 9)}`,
            position: { x: node.position.x + 50, y: node.position.y + 50 },
            selected: true,
        };
        setNodes((nds) => nds.map((n) => ({ ...n, selected: false })).concat(newNode));
    };

    const onDelete = (e) => {
        e.stopPropagation();
        setNodes((nds) => nds.filter((n) => n.id !== id));
        setEdges((eds) => eds.filter((edge) => edge.source !== id && edge.target !== id));
    };

    return (
        <div className="absolute -top-11 right-0 flex items-center gap-1 bg-card/90 backdrop-blur-md border border-border rounded-lg p-1 opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl z-50 pointer-events-auto scale-95 group-hover:scale-100">
            <div className="absolute -bottom-3 left-0 right-0 h-3 bg-transparent" />
            <button onClick={onEdit} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent rounded-md transition-colors" title="Edit Properties"><Pencil className="w-3.5 h-3.5" strokeWidth={2.5} /></button>
            <button onClick={onDuplicate} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent rounded-md transition-colors" title="Duplicate Node"><Copy className="w-3.5 h-3.5" strokeWidth={2.5} /></button>
            <div className="w-px h-4 bg-border mx-0.5"></div>
            <button onClick={onDelete} className="p-1.5 text-red-400/80 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors" title="Delete Node"><Trash2 className="w-3.5 h-3.5" strokeWidth={2.5} /></button>
        </div>
    );
};

// --- 2. Node Components ---

const TriggerNode = ({ id, data, selected, icon: Icon, colorClass, label }) => (
    <div className="relative group">
        <NodeActionButtons id={id} />
        <div className={`
      flex flex-col items-center justify-center w-24 h-24
      bg-card/90 backdrop-blur-sm border transition-all duration-300
      rounded-[2rem] shadow-xl
      ${selected ? 'border-foreground ring-1 ring-foreground/20 ring-offset-4 ring-offset-background scale-105' : 'border-border hover:border-muted-foreground/50'}
    `}>
            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center mb-1.5 border ${colorClass} shadow-inner`}>
                <Icon className="w-5 h-5 shadow-sm" strokeWidth={2} />
            </div>
            <div className="text-[9px] font-bold text-foreground text-center px-2 leading-tight uppercase tracking-tight">
                {data.label || label}
            </div>
        </div>
        <HandleDot type="source" position={Position.Right} className="!-right-1" />
    </div>
);

const DataNode = ({ id, data, selected, icon: Icon, colorClass, typeLabel }) => (
    <div className="relative group">
        <NodeActionButtons id={id} />

        <div className={`
      w-[220px] bg-card/90 backdrop-blur-sm rounded-xl border transition-all duration-300 overflow-hidden shadow-2xl
      ${selected ? 'border-foreground ring-1 ring-foreground/20 ring-offset-4 ring-offset-background scale-[1.02]' : 'border-border hover:border-muted-foreground/30'}
    `}>
            <div className="flex items-center gap-3 p-3 border-b border-border bg-muted/20">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border border-white/5 shadow-sm ${colorClass}`}>
                    <Icon className="w-4 h-4" strokeWidth={2.5} />
                </div>
                <div className="flex flex-col min-w-0">
                    <span className="text-[8px] text-muted-foreground font-bold uppercase tracking-widest">{typeLabel}</span>
                    <span className="text-xs font-bold text-foreground truncate tracking-tight">{data.label}</span>
                </div>
            </div>

            <div className="p-3 bg-card/30">
                {data.value ? (
                    <div className="text-[10px] text-muted-foreground font-mono bg-background/50 p-2.5 rounded-lg border border-border/50 truncate leading-relaxed">
                        {data.value}
                    </div>
                ) : (
                    <div className="text-[10px] text-muted-foreground/40 italic flex items-center gap-1.5 px-1 py-1">
                        <Settings2 className="w-3 h-3 opacity-50" /> Set configuration...
                    </div>
                )}
            </div>
        </div>

        <HandleDot type="target" position={Position.Left} className="!-left-1" />
        <HandleDot type="source" position={Position.Right} className="!-right-1" />
    </div>
);

const GroupNode = ({ id, data, selected, icon: Icon, colorClass, typeLabel }) => (
    <div className="relative group">
        <NodeActionButtons id={id} />
        <HandleDot type="target" position={Position.Left} className="!-left-1" />

        <div className={`
      w-[210px] bg-card/90 backdrop-blur-sm rounded-2xl border transition-all duration-300 shadow-2xl
      ${selected ? 'border-foreground ring-1 ring-foreground/10 ring-offset-4 ring-offset-background scale-[1.02]' : 'border-border hover:border-muted-foreground/30'}
    `}>
            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-2xl">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center border border-white/5 shadow-inner ${colorClass}`}>
                    <Icon className="w-4.5 h-4.5" strokeWidth={2.5} />
                </div>
                <div className="flex flex-col min-w-0">
                    <span className="text-[8px] text-muted-foreground font-bold uppercase tracking-widest">{typeLabel}</span>
                    <span className="text-xs font-bold text-foreground truncate tracking-tight">{data.label || 'Combined Group'}</span>
                </div>
            </div>
        </div>

        <HandleDot type="source" position={Position.Right} className="!-right-1" />
    </div>
);

const EndNode = ({ id, data, selected, icon: Icon }) => (
    <div className="relative group">
        <NodeActionButtons id={id} />
        <HandleDot type="target" position={Position.Left} className="!-left-1" />
        <div className={`
      w-[260px] bg-card/90 backdrop-blur-sm rounded-2xl border transition-all duration-300 overflow-hidden shadow-[0_20px_50px_-15px_rgba(0,0,0,0.5)]
      ${selected ? 'border-blue-500 ring-2 ring-blue-500/10' : 'border-border hover:border-blue-500/30'}
    `}>
            <div className="flex items-center gap-4 p-4 bg-blue-500/5">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border border-blue-500/10 bg-blue-500/10 shadow-inner`}>
                    <Icon className="w-6 h-6 text-blue-400" strokeWidth={2} />
                </div>
                <div className="flex flex-col">
                    <span className="text-[8px] text-blue-400 font-bold uppercase tracking-widest leading-none mb-1">Execution Node</span>
                    <span className="text-sm font-bold text-foreground tracking-tight leading-tight">{data.label}</span>
                </div>
            </div>
            <div className="p-3 bg-muted/20 border-t border-border flex justify-between items-center px-4">
                <div className="flex flex-col">
                    <span className="text-[8px] text-muted-foreground font-bold uppercase">Strategy</span>
                    <span className="text-[10px] text-foreground font-medium">{data.sendMode === 'together' ? 'Batch Blast' : 'Individual Loops'}</span>
                </div>
                <div className="px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[8px] font-bold text-blue-400 tracking-tighter uppercase ring-1 ring-blue-500/5">
                    Production Ready
                </div>
            </div>
        </div>
    </div>
);

const HighlightNode = ({ id, selected, data }) => (
    <>
        <NodeResizer
            color="#B7B1B1"
            isVisible={selected}
            minWidth={100}
            minHeight={100}
            lineStyle={{ borderColor: 'transparent' }}
        />
        <div className="relative group w-full h-full">
            <NodeActionButtons id={id} />
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    backgroundColor: data.color || 'rgba(139, 92, 246, 0.15)',
                    borderRadius: '16px',
                    transition: 'background-color 0.2s ease',
                }}
                className={`border-2 border-transparent ${selected ? 'opacity-100 border-[#B7B1B1]/50 border-dashed' : 'opacity-80 hover:opacity-100'}`}
            />
        </div>
    </>
);

const AudienceTemplateNode = ({ id, data, selected }) => (
    <div className="relative group">
        <NodeActionButtons id={id} />
        <HandleDot type="target" position={Position.Left} className="!-left-1" />

        <div className={`
      w-[230px] bg-card/90 backdrop-blur-sm rounded-2xl border transition-all duration-300 shadow-2xl
      ${selected ? 'border-indigo-500 ring-2 ring-indigo-500/10 scale-[1.02]' : 'border-border hover:border-indigo-500/30'}
    `}>
            <div className="flex items-center gap-3 p-3 bg-indigo-500/5 rounded-2xl">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center border border-indigo-500/20 bg-indigo-500/10 shadow-inner text-indigo-400`}>
                    <UserCog className="w-5 h-5" strokeWidth={2.5} />
                </div>
                <div className="flex flex-col min-w-0">
                    <span className="text-[8px] text-indigo-400 font-bold uppercase tracking-widest">Audience Template</span>
                    <span className="text-xs font-bold text-foreground truncate tracking-tight">{data.groupName || 'Select Group...'}</span>
                </div>
            </div>
            {data.groupName && (
                <div className="px-3 py-2 border-t border-border/50 bg-background/30 rounded-b-2xl">
                    <div className="flex items-center gap-2">
                        <span className="text-[9px] text-muted-foreground">Variables:</span>
                        <div className="flex flex-wrap gap-1">
                            {['Name', 'Email'].map(v => (
                                <span key={v} className="text-[8px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
                                    {`{${v}}`}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>

        <HandleDot type="source" position={Position.Right} className="!-right-1" />
    </div>
);

// --- 3. Node Definitions ---
const AuthNode = (props) => <TriggerNode {...props} icon={Key} label="Auth Keys" colorClass="bg-red-500/10 text-red-500 border-red-500/20" />;
const SubjectNode = (props) => <DataNode {...props} icon={Type} typeLabel="Subject" colorClass="bg-purple-500/20 text-purple-400" />;
const BodyNode = (props) => <DataNode {...props} icon={Type} typeLabel="Normal Body" colorClass="bg-purple-500/20 text-purple-400" />;
const HtmlNode = (props) => <DataNode {...props} icon={FileCode} typeLabel="HTML Body" colorClass="bg-orange-500/20 text-orange-400" />;
const AudienceManualNode = (props) => <DataNode {...props} icon={UserPlus} typeLabel="Manual Input" colorClass="bg-yellow-500/20 text-yellow-400" />;
const AudienceCsvNode = (props) => <DataNode {...props} icon={FileSpreadsheet} typeLabel="CSV/Excel Data" colorClass="bg-green-500/20 text-green-400" />;

const AudienceGroupNode = (props) => <GroupNode {...props} icon={UsersRound} typeLabel="Audience Group" colorClass="bg-cyan-500/20 text-cyan-400" />;
const CustomNode = (props) => <DataNode {...props} icon={Braces} typeLabel="JSON Merge" colorClass="bg-gray-500/20 text-gray-300" />;
const SendNode = (props) => <EndNode {...props} icon={Send} />;

const nodeTypes = {
    auth: AuthNode,
    subject: SubjectNode,
    body: BodyNode,
    htmlBody: HtmlNode,
    audienceManual: AudienceManualNode,
    audienceCsv: AudienceCsvNode,
    audienceGroup: AudienceGroupNode,
    audienceTemplate: AudienceTemplateNode,
    custom: CustomNode,
    sendAction: SendNode,
    highlight: HighlightNode,
};

// --- 4. Logic Engine ---
const executeWorkflow = async (nodes, edges) => {
    const sendNodes = nodes.filter(n => n.type === 'sendAction');
    if (sendNodes.length === 0) throw new Error("No 'Send Action' nodes found.");

    let allResults = [];

    const gatherPayload = (targetNodeId, visited = new Set()) => {
        if (visited.has(targetNodeId)) return {};
        visited.add(targetNodeId);

        let data = {};
        const incomingEdges = edges.filter(e => e.target === targetNodeId);

        incomingEdges.forEach(edge => {
            const sourceNode = nodes.find(n => n.id === edge.source);
            if (!sourceNode) return;

            const upstreamData = gatherPayload(sourceNode.id, visited);

            for (const key in upstreamData) {
                if (key === 'to' && data.to && upstreamData.to) {
                    data.to = `${data.to}, ${upstreamData.to}`;
                } else {
                    data[key] = upstreamData[key];
                }
            }

            const value = sourceNode.data?.value?.trim() || '';

            switch (sourceNode.type) {
                case 'auth': {
                    const nodeKey = sourceNode.data.apiKey?.trim();
                    const nodeToken = sourceNode.data.googleToken?.trim();
                    data.api_key = nodeKey || getSavedApiKey() || undefined;
                    if (nodeToken) {
                        try { data.google_token = JSON.parse(nodeToken); }
                        catch (e) { data.google_token = { access_token: nodeToken }; }
                    } else {
                        const saved = getSavedGoogleToken();
                        if (saved) {
                            try { data.google_token = JSON.parse(saved); }
                            catch (e) { data.google_token = { access_token: saved }; }
                        }
                    }
                    break;
                }
                case 'subject':
                    if (value) data.subject = value; break;
                case 'body':
                    if (value) data.text = value; break;
                case 'htmlBody':
                    if (value) data.html = value; break;
                case 'audienceManual':
                case 'audienceCsv':
                    if (value) data.to = data.to ? `${data.to}, ${value}` : value; break;
                case 'audienceTemplate':
                    if (sourceNode.data.groupId && sourceNode.data.contacts) {
                        data.templateContacts = sourceNode.data.contacts;
                    }
                    break;
                case 'audienceGroup':
                    break;
                case 'custom':
                    if (value) { try { Object.assign(data, JSON.parse(value)); } catch (e) { } } break;
            }
        });

        return data;
    };

    for (const sendNode of sendNodes) {
        const payload = gatherPayload(sendNode.id);
        const actionLabel = sendNode.data.label || 'Send Action';
        const sendMode = sendNode.data.sendMode || 'separate';

        const errors = [];
        if (!payload.api_key) errors.push("Missing Firebase API Key");
        if (!payload.google_token) errors.push("Missing Google Token");
        if (!payload.to) errors.push("Missing Recipients");
        if (!payload.subject) errors.push("Missing Subject");
        if (!payload.text && !payload.html) errors.push("Missing Content (Text or HTML)");

        if (errors.length > 0) {
            allResults.push({ action: actionLabel, status: 'Validation Failed', error: errors.join(", ") });
            continue;
        }

        const endpoint = payload.html
            ? 'https://api0utmail-test-email.vercel.app/sendHtml'
            : 'https://api0utmail-test-email.vercel.app/send';

        const recipients = payload.to.split(',').map(e => e.trim()).filter(e => e);

        if (sendMode === 'separate') {
            const finalRecipients = [];

            // If we have an audienceTemplate, we iterate over ITS contacts
            if (payload.templateContacts && Array.isArray(payload.templateContacts)) {
                payload.templateContacts.forEach(contact => {
                    finalRecipients.push({
                        to: contact.Email || contact.email || '',
                        metadata: contact
                    });
                });
            } else {
                // Fallback to traditional combined 'to' string
                const recipients = (payload.to || '').split(',').map(e => e.trim()).filter(e => e);
                recipients.forEach(r => finalRecipients.push({ to: r, metadata: {} }));
            }

            for (const item of finalRecipients) {
                if (!item.to) continue;

                // Template replacement logic
                let finalSubject = payload.subject || '';
                let finalText = payload.text || '';
                let finalHtml = payload.html || '';

                // Replace placeholders with metadata values
                Object.entries(item.metadata).forEach(([key, val]) => {
                    const regex = new RegExp(`{${key}}`, 'gi');
                    finalSubject = finalSubject.replace(regex, val);
                    finalText = finalText.replace(regex, val);
                    finalHtml = finalHtml.replace(regex, val);
                });

                const finalBody = {
                    ...payload,
                    to: item.to,
                    subject: finalSubject,
                    text: finalText,
                    html: finalHtml
                };

                // Remove internal fields before sending
                delete finalBody.templateContacts;

                try {
                    const res = await fetch(endpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(finalBody)
                    });

                    if (res.ok) allResults.push({ action: actionLabel, target: item.to, status: 'Sent' });
                    else allResults.push({ action: actionLabel, target: item.to, status: 'Failed', error: `HTTP ${res.status}` });
                } catch (err) {
                    allResults.push({ action: actionLabel, target: item.to, status: 'Failed', error: 'Network Error' });
                }
            }
        } else {
            // Batch mode (no templating supported for batch yet as per traditional email constraints)
            const recipients = (payload.to || '').split(',').map(e => e.trim()).filter(e => e);
            const finalBody = { ...payload, to: recipients.join(',') };
            delete finalBody.templateContacts;

            try {
                const res = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(finalBody)
                });

                if (res.ok) allResults.push({ action: actionLabel, target: 'Batch (All)', status: 'Sent' });
                else allResults.push({ action: actionLabel, target: 'Batch (All)', status: 'Failed', error: `HTTP ${res.status}` });
            } catch (err) {
                allResults.push({ action: actionLabel, target: 'Batch (All)', status: 'Failed', error: 'Network Error' });
            }
        }
    }

    return allResults;
};

// --- 5. UI Components ---

const PropertiesPanel = ({ selectedNode, setNodes, onClose }) => {
    const { userData } = useAuth();
    const [groups, setGroups] = useState([]);
    const [loadingGroups, setLoadingGroups] = useState(false);

    const updateData = useCallback((field, value) => {
        setNodes((nds) => nds.map((n) => n.id === selectedNode.id ? { ...n, data: { ...n.data, [field]: value } } : n));
    }, [selectedNode, setNodes]);

    // Fetch audience groups if Audience Template node is selected
    useEffect(() => {
        if (selectedNode?.type === 'audienceTemplate' && userData?.apiKey) {
            setLoadingGroups(true);
            const r = ref(db, `audiences/${userData.apiKey}`);
            get(r).then(snap => {
                if (snap.exists()) {
                    const data = snap.val();
                    setGroups(Object.entries(data).map(([id, v]) => ({ id, ...v })));
                } else {
                    setGroups([]);
                }
                setLoadingGroups(false);
            }).catch(() => {
                setLoadingGroups(false);
            });
        }
    }, [selectedNode?.type, userData?.apiKey]);

    if (!selectedNode) return null;

    const isAudience = ['audienceManual', 'audienceCsv'].includes(selectedNode.type);
    const isContent = ['subject', 'body', 'htmlBody'].includes(selectedNode.type);

    return (
        <aside className="absolute top-4 right-4 bottom-24 w-[340px] bg-card/60 backdrop-blur-xl border border-border rounded-xl shadow-[0_30px_60px_-15px_rgba(0,0,0,0.6)] flex flex-col z-20 animate-in slide-in-from-right-8 duration-500 ease-out overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/10">
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.15em]">Node Configuration</span>
                        <div className="w-1 h-1 rounded-full bg-indigo-500 shadow-[0_0_5px_rgba(99,102,241,0.5)]" />
                    </div>
                    <span className="text-xs font-bold text-foreground font-mono bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 w-fit">{selectedNode.type}</span>
                </div>
                <button
                    onClick={onClose}
                    className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent rounded-full transition-all"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-6 space-y-7 custom-scrollbar">

                {(selectedNode.type === 'sendAction' || selectedNode.type === 'audienceGroup') && (
                    <div>
                        <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase">Node Label</label>
                        <input type="text" className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:border-ring outline-none transition-colors" value={selectedNode.data.label || ''} onChange={(e) => updateData('label', e.target.value)} />
                    </div>
                )}

                {selectedNode.type === 'sendAction' && (
                    <div>
                        <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase">Send Strategy</label>
                        <select className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:border-ring outline-none appearance-none transition-colors" value={selectedNode.data.sendMode || 'separate'} onChange={(e) => updateData('sendMode', e.target.value)}>
                            <option value="separate">Send individually to everyone</option>
                            <option value="together">Send to everyone at once (Batch)</option>
                        </select>
                        <p className="text-[9px] text-muted-foreground mt-2">
                            {selectedNode.data.sendMode === 'together' ? "All recipients receive one email together." : "Loops through the audience list and sends separately."}
                        </p>
                    </div>
                )}

                {selectedNode.type === 'auth' && (
                    <>
                        <div>
                            <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase">Firebase API Key</label>
                            <input type="password" className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:border-ring outline-none font-mono transition-colors" placeholder="YOUR_FIREBASE_KEY" value={selectedNode.data.apiKey || ''} onChange={(e) => updateData('apiKey', e.target.value)} />
                        </div>
                        <div>
                            <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase">Google Token</label>
                            <textarea className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:border-ring outline-none h-24 font-mono transition-colors" placeholder={'Paste Raw String or JSON:\n{ "access_token": "..." }'} value={selectedNode.data.googleToken || ''} onChange={(e) => updateData('googleToken', e.target.value)} />
                            <p className="text-[9px] text-muted-foreground mt-2">Paste the JSON object or just the raw token string.</p>
                        </div>
                    </>
                )}

                {selectedNode.type === 'audienceTemplate' && (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase">Select Audience Group</label>
                            {loadingGroups ? (
                                <div className="h-9 w-full bg-muted/20 animate-pulse rounded-lg border border-border" />
                            ) : groups.length === 0 ? (
                                <p className="text-[10px] text-red-400 italic">No groups found in your database.</p>
                            ) : (
                                <select
                                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:border-ring outline-none appearance-none transition-colors"
                                    value={selectedNode.data.groupId || ''}
                                    onChange={(e) => {
                                        const group = groups.find(g => g.id === e.target.value);
                                        if (group) {
                                            updateData('groupId', group.id);
                                            updateData('groupName', group.name);
                                            updateData('contacts', group.contacts || []);
                                        }
                                    }}
                                >
                                    <option value="">Choose a group...</option>
                                    {groups.map(g => (
                                        <option key={g.id} value={g.id}>{g.name} ({g.contacts?.length || 0})</option>
                                    ))}
                                </select>
                            )}
                        </div>

                        {selectedNode.data.groupId && selectedNode.data.contacts && (
                            <div>
                                <label className="block text-[10px] text-muted-foreground font-bold mb-2 uppercase">Available placeholders</label>
                                <div className="flex flex-wrap gap-1.5">
                                    {Object.keys(selectedNode.data.contacts[0] || {}).map(key => (
                                        <span
                                            key={key}
                                            className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono flex items-center gap-1 group/chip cursor-default"
                                        >
                                            <span className="opacity-50 text-[8px]">{'{'}</span>
                                            {key}
                                            <span className="opacity-50 text-[8px] font-bold">{'}'}</span>
                                        </span>
                                    ))}
                                </div>
                                <p className="text-[9px] text-muted-foreground mt-2 leading-relaxed italic">
                                    Use these in your subject or body nodes to personalize emails.
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {selectedNode.type === 'highlight' && (
                    <div>
                        <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase">Highlight Color</label>
                        <input type="text" className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:border-ring outline-none transition-colors" value={selectedNode.data.color || ''} onChange={(e) => updateData('color', e.target.value)} />

                        <label className="block text-[10px] text-muted-foreground font-bold mt-4 mb-2 uppercase">Presets</label>
                        <div className="flex gap-2">
                            <button onClick={() => updateData('color', 'rgba(139, 92, 246, 0.15)')} className="w-6 h-6 rounded-full bg-purple-500/30 border border-purple-500 transition-transform hover:scale-110" title="Purple" />
                            <button onClick={() => updateData('color', 'rgba(59, 130, 246, 0.15)')} className="w-6 h-6 rounded-full bg-blue-500/30 border border-blue-500 transition-transform hover:scale-110" title="Blue" />
                            <button onClick={() => updateData('color', 'rgba(34, 197, 94, 0.15)')} className="w-6 h-6 rounded-full bg-green-500/30 border border-green-500 transition-transform hover:scale-110" title="Green" />
                            <button onClick={() => updateData('color', 'rgba(239, 68, 68, 0.15)')} className="w-6 h-6 rounded-full bg-red-500/30 border border-red-500 transition-transform hover:scale-110" title="Red" />
                            <button onClick={() => updateData('color', 'rgba(234, 179, 8, 0.15)')} className="w-6 h-6 rounded-full bg-yellow-500/30 border border-yellow-500 transition-transform hover:scale-110" title="Yellow" />
                        </div>
                    </div>
                )}

                {isAudience && (
                    <div>
                        <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase">
                            {selectedNode.type === 'audienceCsv' ? 'Paste CSV Data' : 'Emails (Comma separated)'}
                        </label>
                        <textarea className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:border-ring outline-none h-32 resize-none leading-relaxed transition-colors" placeholder="test@email.com, other@email.com" value={selectedNode.data.value || ''} onChange={(e) => updateData('value', e.target.value)} />
                    </div>
                )}

                {isContent && (
                    <div>
                        <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase">Content Data</label>
                        <textarea className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:border-ring outline-none h-32 resize-none leading-relaxed font-mono transition-colors" placeholder={selectedNode.type === 'htmlBody' ? "<h1>Hello World</h1>" : "Enter text..."} value={selectedNode.data.value || ''} onChange={(e) => updateData('value', e.target.value)} />
                    </div>
                )}
            </div>
        </aside>
    );
};

const DockButton = ({ icon: Icon, label, color, onClick }) => (
    <button onClick={onClick} className="group relative flex items-center justify-center w-11 h-11 rounded-xl bg-background/50 border border-border/50 hover:border-indigo-500/50 hover:bg-indigo-500/5 transition-all duration-300 shadow-lg hover:scale-110 active:scale-95">
        <Icon className={`w-5 h-5 ${color} transition-all group-hover:drop-shadow-[0_0_8px_rgba(currentColor,0.5)]`} />
        <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-foreground text-background text-[10px] font-bold px-2 py-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-all duration-300 whitespace-nowrap pointer-events-none shadow-2xl translate-y-2 group-hover:translate-y-0">
            {label}
        </span>
    </button>
);

const FloatingDock = ({ addNode }) => (
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 p-2 bg-background/60 backdrop-blur-xl border border-border rounded-[2rem] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.6)] animate-in slide-in-from-bottom-8 duration-700">
        <div className="flex items-center gap-2 px-1">
            <DockButton icon={Key} label="Credentials" color="text-red-400" onClick={() => addNode('auth')} />
        </div>

        <div className="w-px h-6 bg-border mx-1 opacity-50"></div>
        <div className="flex items-center gap-2">
            <DockButton icon={Type} label="Email Subject" color="text-purple-400" onClick={() => addNode('subject')} />
            <DockButton icon={Type} label="Text Body" color="text-purple-400" onClick={() => addNode('body')} />
            <DockButton icon={FileCode} label="HTML Content" color="text-orange-400" onClick={() => addNode('htmlBody')} />
        </div>

        <div className="w-px h-6 bg-border mx-1 opacity-50"></div>
        <div className="flex items-center gap-2">
            <DockButton icon={UserPlus} label="Manual List" color="text-yellow-400" onClick={() => addNode('audienceManual')} />
            <DockButton icon={FileSpreadsheet} label="CSV Import" color="text-green-400" onClick={() => addNode('audienceCsv')} />
            <DockButton icon={UserCog} label="Audience Template" color="text-indigo-400" onClick={() => addNode('audienceTemplate')} />
            <DockButton icon={UsersRound} label="Audience Group" color="text-cyan-400" onClick={() => addNode('audienceGroup')} />
        </div>

        <div className="w-px h-6 bg-border mx-1 opacity-50"></div>
        <div className="flex items-center gap-2">
            <DockButton icon={Square} label="Context Frame" color="text-purple-300" onClick={() => addNode('highlight')} />
        </div>

        <div className="w-px h-6 bg-border mx-1 opacity-50"></div>
        <div className="flex items-center gap-2 px-1">
            <DockButton icon={Send} label="Dispatcher" color="text-blue-400" onClick={() => addNode('sendAction')} />
        </div>
    </div>
);

// ─── Save Modal ───────────────────────────────────────────────────────────────
// (initialName / initialDescription pre-filled from the already-loaded workflow)
const SaveModal = ({ onClose, onSave, isSaving, initialName = '', initialDescription = '' }) => {
    const [name, setName] = useState(initialName);
    const [description, setDescription] = useState(initialDescription);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onSave({ name: name.trim(), description: description.trim() });
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="rounded-lg border border-border bg-card p-6 w-full max-w-sm shadow-xl animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-md bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                        <Save size={16} className="text-indigo-400" strokeWidth={2} />
                    </div>
                    <div>
                        <h3 className="text-base font-semibold text-foreground leading-tight">Save Workflow</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">Give your workflow a name to save it.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase tracking-wider">
                            Workflow Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            autoFocus
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g. Monthly Newsletter"
                            className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring transition-colors"
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] text-muted-foreground font-bold mb-1.5 uppercase tracking-wider">
                            Description <span className="text-muted-foreground/50">(optional)</span>
                        </label>
                        <textarea
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            placeholder="What does this workflow do?"
                            rows={3}
                            className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring resize-none transition-colors"
                        />
                    </div>
                    <div className="flex gap-2 justify-end pt-1">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="h-9 px-4 text-sm font-medium rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving || !name.trim()}
                            className="h-9 px-4 text-sm font-medium rounded-md bg-foreground text-background hover:bg-foreground/90 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                            {isSaving ? 'Saving…' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// --- 6. Main Editor Application ---
export default function Editor() {
    const { projectId } = useParams();
    const reactFlowWrapper = useRef(null);
    const [reactFlowInstance, setReactFlowInstance] = useState(null);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [isRunning, setIsRunning] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [showSaveModal, setShowSaveModal] = useState(false);
    const [toasts, setToasts] = useState([]);
    const [drawRect, setDrawRect] = useState(null);
    const [workflowName, setWorkflowName] = useState('Untitled Workflow');
    const [workflowDescription, setWorkflowDescription] = useState('');
    const [workflowLoading, setWorkflowLoading] = useState(true);
    const [workflowCreatedAt, setWorkflowCreatedAt] = useState(null);

    const { userData } = useAuth();

    const addToast = (title, type = 'success', details = null) => {
        const id = Math.random().toString(36).substr(2, 9);
        setToasts(t => [...t, { id, title, type, details }]);
        setTimeout(() => setToasts(t => t.filter(toast => toast.id !== id)), 6000);
    };

    // Default demo nodes (used when projectId is 'demo' or no data exists)
    const DEFAULT_NODES = [
        { id: 'hl-1', type: 'highlight', position: { x: 230, y: 340 }, style: { width: 330, height: 260 }, data: { color: 'rgba(59, 130, 246, 0.1)' }, zIndex: -1 },
        { id: 'auth-1', type: 'auth', position: { x: 50, y: 300 }, data: { label: 'Credentials', apiKey: '', googleToken: '' } },
        { id: 'sub-1', type: 'subject', position: { x: 300, y: 150 }, data: { label: 'Subject', value: 'Hello via API' } },
        { id: 'body-1', type: 'htmlBody', position: { x: 300, y: 240 }, data: { label: 'HTML Message', value: '<h1>Hello!</h1>' } },
        { id: 'aud-manual', type: 'audienceManual', position: { x: 250, y: 380 }, data: { label: 'Manual Input', value: 'dev@test.com' } },
        { id: 'aud-csv', type: 'audienceCsv', position: { x: 250, y: 490 }, data: { label: 'Excel Import', value: 'user@test.com' } },
        { id: 'group-1', type: 'audienceGroup', position: { x: 530, y: 440 }, data: { label: 'All Subscribers' } },
        { id: 'send-1', type: 'sendAction', position: { x: 800, y: 280 }, data: { label: 'Campaign Dispatcher', sendMode: 'separate' } },
    ];
    const DEFAULT_EDGES = [
        { id: 'e1', source: 'auth-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 } },
        { id: 'e2', source: 'sub-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 } },
        { id: 'e3', source: 'body-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 } },
        { id: 'e4', source: 'aud-manual', target: 'group-1', type: 'smoothstep', style: { stroke: '#3B82F6', strokeWidth: 1.5 } },
        { id: 'e5', source: 'aud-csv', target: 'group-1', type: 'smoothstep', style: { stroke: '#3B82F6', strokeWidth: 1.5 } },
        { id: 'e6', source: 'group-1', target: 'send-1', type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 1.5 } },
    ];

    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);

    // ─── Load workflow from Firebase ───────────────────────────────────────────
    useEffect(() => {
        if (!userData?.apiKey || !projectId) { setWorkflowLoading(false); return; }

        const load = async () => {
            try {
                const snap = await get(ref(db, `workflows/${userData.apiKey}/${projectId}`));
                if (snap.exists()) {
                    const data = snap.val();
                    setWorkflowName(data.name || 'Untitled Workflow');
                    setWorkflowDescription(data.description || '');
                    setWorkflowCreatedAt(data.createdAt || null);
                    setNodes(data.nodes?.length ? data.nodes : DEFAULT_NODES);
                    setEdges(data.edges?.length ? data.edges : DEFAULT_EDGES);
                } else {
                    // Workflow not found — load demo canvas
                    setNodes(DEFAULT_NODES);
                    setEdges(DEFAULT_EDGES);
                }
            } catch (err) {
                setNodes(DEFAULT_NODES);
                setEdges(DEFAULT_EDGES);
            } finally {
                setWorkflowLoading(false);
            }
        };

        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userData?.apiKey, projectId]);

    const onConnect = useCallback((params) => setEdges((eds) => addEdge({ ...params, type: 'smoothstep', style: { stroke: '#B7B1B1', strokeWidth: 2 }, animated: true }, eds)), [setEdges]);

    // Handle Right-Click & Drag for Rectangles
    const handleRightDown = (e) => {
        if (e.button === 2 && reactFlowWrapper.current) {
            e.preventDefault();
            const bounds = reactFlowWrapper.current.getBoundingClientRect();
            const startX = e.clientX - bounds.left;
            const startY = e.clientY - bounds.top;
            setDrawRect({ startX, startY, currentX: startX, currentY: startY });
        }
    };

    const handleRightMove = (e) => {
        if (drawRect && reactFlowWrapper.current) {
            const bounds = reactFlowWrapper.current.getBoundingClientRect();
            setDrawRect(prev => ({ ...prev, currentX: e.clientX - bounds.left, currentY: e.clientY - bounds.top }));
        }
    };

    const handleRightUp = (e) => {
        if (drawRect && e.button === 2) {
            const w = Math.abs(drawRect.currentX - drawRect.startX);
            const h = Math.abs(drawRect.currentY - drawRect.startY);

            if (w > 30 && h > 30 && reactFlowInstance) {
                const topLeft = reactFlowInstance.project({
                    x: Math.min(drawRect.startX, drawRect.currentX),
                    y: Math.min(drawRect.startY, drawRect.currentY)
                });
                const bottomRight = reactFlowInstance.project({
                    x: Math.max(drawRect.startX, drawRect.currentX),
                    y: Math.max(drawRect.startY, drawRect.currentY)
                });

                const newNode = {
                    id: `hl_${Math.random().toString(36).substr(2, 9)}`,
                    type: 'highlight',
                    position: topLeft,
                    style: { width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y },
                    zIndex: -1,
                    data: { color: 'rgba(139, 92, 246, 0.15)' },
                    selected: true
                };
                setNodes(nds => nds.map(n => ({ ...n, selected: false })).concat(newNode));
            }
            setDrawRect(null);
        }
    };

    const addNode = useCallback((type) => {
        if (!reactFlowInstance) return;

        const center = reactFlowInstance.project({
            x: window.innerWidth / 2,
            y: window.innerHeight / 2 - 60,
        });

        const isHighlight = type === 'highlight';
        const newNode = {
            id: `node_${Math.random().toString(36).substr(2, 9)}`,
            type,
            position: center,
            selected: true,
            zIndex: isHighlight ? -1 : 0,
            style: isHighlight ? { width: 300, height: 300 } : {},
            data: {
                label: type === 'sendAction' ? 'Send Email' : isHighlight ? '' : 'New Node',
                ...(isHighlight ? { color: 'rgba(139, 92, 246, 0.15)' } : {})
            },
        };

        setNodes((nds) => nds.map(n => ({ ...n, selected: false })).concat(newNode));
    }, [reactFlowInstance, setNodes]);

    const handleRun = async () => {
        if (!userData?.apiKey) {
            addToast('Not authenticated', 'error', 'You must be logged in to execute workflows.');
            return;
        }

        setIsRunning(true);
        try {
            const results = await executeWorkflow(reactFlowInstance.getNodes(), reactFlowInstance.getEdges());

            const successes = results.filter(r => r.status === 'Sent');
            const failures = results.filter(r => r.status !== 'Sent' && r.status !== 'Validation Failed');

            // ─── Save logs to Firebase ───────────────────────────────────────────
            const logsRef = ref(db, `${userData.apiKey}/emails`);
            const now = new Date().toISOString();

            // We log every attempt (Sent or Failed) to the dashboard
            const logPromises = results.map(res => {
                // Skip validation failures for the main log unless they have a target
                if (res.status === 'Validation Failed') return null;

                return push(logsRef, {
                    email: res.target || 'Unknown Recipient',
                    status: res.status.toLowerCase(), // 'sent' or 'failed'
                    addedAt: now,
                    workflowId: projectId,
                    workflowName: workflowName,
                    action: res.action
                });
            }).filter(p => p !== null);

            if (logPromises.length > 0) {
                await Promise.all(logPromises);
            }

            if (successes.length > 0) {
                addToast('Execution Successful', 'success', `Successfully delivered ${successes.length} emails. Logs updated on dashboard.`);
            }
            if (failures.length > 0) {
                const errorDetails = failures.map(f => `• [${f.action}] ${f.target || ''}: ${f.error}`).join('\n');
                addToast(`${failures.length} Deployments Failed`, 'error', errorDetails);
            }
        } catch (err) {
            addToast('Workflow Error', 'error', err.message);
        } finally {
            setIsRunning(false);
        }
    };

    // Recursively remove undefined values from an object (Firebase rejects undefined)
    const cleanObject = (obj) => {
        if (obj === null || typeof obj !== 'object') return obj;

        // Handle Arrays
        if (Array.isArray(obj)) {
            return obj.map(cleanObject);
        }

        // Handle Objects
        const cleaned = {};
        Object.keys(obj).forEach(key => {
            const val = obj[key];
            if (val !== undefined) {
                cleaned[key] = cleanObject(val);
            }
        });
        return cleaned;
    };

    // ─── Save to Firebase (Direct Update) ──────────────────────────────────────
    const handleSave = async (manualData = null) => {
        if (!userData?.apiKey) {
            addToast('Not authenticated', 'error', 'You must be logged in to save.');
            return;
        }

        setIsSaving(true);

        try {
            const currentNodes = reactFlowInstance ? reactFlowInstance.getNodes() : nodes;
            const currentEdges = reactFlowInstance ? reactFlowInstance.getEdges() : edges;

            const serialisableNodes = currentNodes.map(({ id, type, position, data, zIndex, style }) => ({
                id, type, position, data, zIndex: zIndex ?? 0,
                style: style ? { width: style.width, height: style.height } : {}
            }));

            // Use passed data (from modal) OR fallback to current state
            const finalName = manualData?.name || workflowName;
            const finalDescription = manualData?.description !== undefined ? manualData.description : workflowDescription;

            const workflowData = {
                name: finalName,
                description: finalDescription || '',
                nodes: serialisableNodes,
                edges: currentEdges.map(({ id, source, target, type, style, animated }) => ({
                    id, source, target, type: type || 'smoothstep',
                    style: style || {}, animated: animated || false
                })),
                nodeCount: serialisableNodes.filter(n => n.type !== 'highlight').length,
                createdAt: workflowCreatedAt || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            const workflowRef = ref(db, `workflows/${userData.apiKey}/${projectId}`);
            await set(workflowRef, cleanObject(workflowData));

            if (manualData) {
                setWorkflowName(finalName);
                setWorkflowDescription(finalDescription);
                setShowSaveModal(false);
            }
            addToast('Workflow Saved', 'success', `Changes persisted successfully.`);
        } catch (err) {
            addToast('Save Failed', 'error', err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const selectedNode = nodes.find(n => n.selected);

    return (
        <ReactFlowProvider>
            <div
                className="flex flex-col h-screen bg-background text-foreground font-sans selection:bg-[#B7B1B1] selection:text-[#131010] overflow-hidden relative"
                onContextMenu={(e) => e.preventDefault()}
                onMouseDown={handleRightDown}
            >
                {/* Dot pattern */}
                <DotPattern />

                {/* Save Modal (Use for editing details if needed, but not on every save) */}
                {showSaveModal && (
                    <SaveModal
                        onClose={() => setShowSaveModal(false)}
                        onSave={handleSave}
                        isSaving={isSaving}
                        initialName={workflowName}
                        initialDescription={workflowDescription}
                    />
                )}

                {/* Global drawing overlay */}
                {drawRect && (
                    <div
                        className="absolute inset-0 z-[100] cursor-crosshair"
                        onMouseMove={handleRightMove}
                        onMouseUp={handleRightUp}
                        onContextMenu={e => e.preventDefault()}
                    >
                        <div
                            className="absolute border-2 border-dashed border-purple-500 bg-purple-500/20 rounded-xl pointer-events-none"
                            style={{
                                left: Math.min(drawRect.startX, drawRect.currentX),
                                top: Math.min(drawRect.startY, drawRect.currentY),
                                width: Math.abs(drawRect.currentX - drawRect.startX),
                                height: Math.abs(drawRect.currentY - drawRect.startY),
                            }}
                        />
                    </div>
                )}

                {/* ─── Header ──────────────────────────────────────────────────────────── */}
                <header className="h-14 min-h-[52px] bg-background/80 backdrop-blur-md border-b border-border flex items-center justify-between px-4 z-50 shrink-0 relative">
                    {/* Left: back + title */}
                    <div className="flex items-center gap-3">
                        <Link
                            to="/workflows"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </Link>
                        <div className="h-4 w-px bg-border" />
                        <div className="flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1">
                            <WorkflowIcon size={13} className="text-muted-foreground" strokeWidth={2} />
                            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider hidden sm:block">Editor</span>
                        </div>
                        <div>
                            <h1 className="text-sm font-semibold text-foreground tracking-tight">{workflowName}</h1>
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse inline-block"></span>
                                {workflowLoading ? 'Loading…' : 'Ready to Execute'}
                            </div>
                        </div>
                    </div>

                    {/* Right: actions */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setSidebarOpen(!sidebarOpen)}
                            className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border transition-all duration-300 ${sidebarOpen ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 shadow-inner' : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/10'}`}
                            title="Toggle Architecture Panel"
                        >
                            <Layers className="w-4 h-4" strokeWidth={sidebarOpen ? 2.5 : 2} />
                        </button>

                        <div className="h-4 w-px bg-border mx-1" />

                        {/* Direct Save Button (No modal) */}
                        <button
                            onClick={() => handleSave()}
                            disabled={isSaving}
                            className={`
                              h-9 min-h-[36px] px-4 rounded-md text-[11px] font-bold tracking-tight shadow-xl transition-all flex items-center gap-2
                              ${isSaving
                                    ? 'bg-muted/20 text-muted-foreground border border-border opacity-50 cursor-not-allowed'
                                    : 'bg-foreground text-background hover:bg-white hover:scale-[1.02] active:scale-95 border border-transparent'
                                }
                            `}
                        >
                            {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
                            {isSaving ? 'PERSISTING...' : 'SAVE CHANGES'}
                        </button>

                        {/* Execute Button */}
                        <button
                            onClick={handleRun}
                            disabled={isRunning}
                            className={`
                              h-9 min-h-[36px] px-4 rounded-md text-[11px] font-bold tracking-tight shadow-[0_10px_20px_-5px_rgba(16,185,129,0.3)] transition-all flex items-center gap-2
                              ${isRunning
                                    ? 'bg-emerald-500/20 text-emerald-400 opacity-50 cursor-not-allowed'
                                    : 'bg-emerald-500 text-white hover:bg-emerald-400 hover:scale-[1.02] active:scale-95'
                                }
                            `}
                        >
                            {isRunning ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} fill="currentColor" />}
                            {isRunning ? 'EXECUTING...' : 'EXECUTE'}
                        </button>
                    </div>
                </header>

                {/* ─── Canvas ──────────────────────────────────────────────────────────── */}
                <div className="flex-1 relative" ref={reactFlowWrapper}>
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onConnect={onConnect}
                        onInit={setReactFlowInstance}
                        onPaneClick={() => setNodes(nds => nds.map(n => ({ ...n, selected: false })))}
                        nodeTypes={nodeTypes}
                        defaultViewport={{ x: 150, y: 50, zoom: 0.65 }}
                        minZoom={0.1}
                        maxZoom={2}
                        className="bg-[#0c0c0c]"
                    >
                        <Background
                            color="hsl(var(--muted-foreground) / 0.12)"
                            gap={30}
                            size={1.5}
                            variant="dots"
                        />
                        <Controls
                            position="bottom-right"
                            className="!bg-card !border-border !shadow-xl [&>button]:!border-b-border [&>button_svg]:!fill-muted-foreground hover:[&>button_svg]:!fill-foreground !mb-6 !mr-6"
                        />
                    </ReactFlow>

                    {/* Nodes List Sidebar (Left) */}
                    <aside className={`absolute top-4 left-4 bottom-24 w-64 bg-card/60 backdrop-blur-xl border border-border rounded-xl shadow-[0_20px_50px_-15px_rgba(0,0,0,0.5)] z-20 flex flex-col transition-all duration-500 ${sidebarOpen ? 'translate-x-0' : '-translate-x-[calc(100%+1rem)]'}`}>
                        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/5">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em]">Architecture</span>
                            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[8px] font-bold text-emerald-500 tracking-tight">LIVE</div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                            <div className="px-2 py-1 mb-2 text-[8px] font-bold text-muted-foreground/40 uppercase tracking-widest leading-loose">Layers</div>
                            {nodes.map(n => (
                                <div
                                    key={n.id}
                                    onClick={() => setNodes(nds => nds.map(node => ({ ...node, selected: node.id === n.id })))}
                                    className={`
                                      group px-3 py-2.5 text-[11px] font-medium cursor-pointer rounded-lg mb-1 flex items-center gap-3 transition-all
                                      ${n.selected
                                            ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/10 border border-transparent'
                                        }
                                    `}
                                >
                                    <div className={`
                                      w-2 h-2 rounded-full shrink-0 transition-all group-hover:scale-125
                                      ${n.type === 'sendAction' ? 'bg-blue-500' : n.type === 'highlight' ? 'bg-purple-500' : 'bg-muted-foreground/60'}
                                      ${n.selected ? 'ring-4 ring-current/10 scale-125' : ''}
                                    `} />
                                    <span className="truncate flex-1 tracking-tight">{n.type === 'highlight' ? 'Context Boundary' : n.data.label}</span>
                                    {n.selected && <div className="w-1 h-3 bg-indigo-500 rounded-full" />}
                                </div>
                            ))}
                        </div>
                    </aside>

                    {/* Properties Panel */}
                    <PropertiesPanel
                        selectedNode={selectedNode}
                        setNodes={setNodes}
                        onClose={() => setNodes(nds => nds.map(n => ({ ...n, selected: false })))}
                    />

                    {/* Floating Dock */}
                    <FloatingDock addNode={addNode} />

                    {/* ─── Toasts ─────────────────────────────────────────────────────── */}
                    <div className="absolute top-4 right-4 z-[100] flex flex-col gap-3 pointer-events-none">
                        {toasts.map(toast => (
                            <div key={toast.id} className={`p-4 rounded-xl border flex gap-3 shadow-2xl bg-card w-[350px] animate-in slide-in-from-right-5 fade-in duration-300 pointer-events-auto ${toast.type === 'success' ? 'border-green-500/30' : 'border-red-500/30'}`}>
                                {toast.type === 'success'
                                    ? <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                                    : <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                                }
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-foreground">{toast.title}</p>
                                    {toast.details && <p className="text-xs text-muted-foreground mt-1.5 whitespace-pre-wrap leading-relaxed">{toast.details}</p>}
                                </div>
                                <button onClick={() => setToasts(t => t.filter(x => x.id !== toast.id))} className="text-muted-foreground hover:text-foreground shrink-0 h-fit transition-colors"><X className="w-4 h-4" /></button>
                            </div>
                        ))}
                    </div>

                </div>
            </div>
        </ReactFlowProvider>
    );
}
