import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, onValue } from 'firebase/database';
import {
  Bot, Send, Menu, Users, Loader2, Copy, Check,
  AtSign, Slash, ChevronRight, Sparkles
} from 'lucide-react';

// Dot pattern
const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

// Skills
const SKILLS = [
  { id: 'send_email', label: 'Send email', desc: 'Send an email to an audience group', icon: '✉️' },
  { id: 'create_workflow', label: 'Create workflow', desc: 'Build a new automation workflow', icon: '⚡' },
  { id: 'broadcast', label: 'Broadcast', desc: 'Broadcast message to multiple groups', icon: '📢' },
  { id: 'get_stats', label: 'Get stats', desc: 'View email delivery statistics', icon: '📊' },
  { id: 'list_audiences', label: 'List audiences', desc: 'Show all audience groups', icon: '👥' },
  { id: 'help', label: 'Help', desc: 'Get help with available commands', icon: '❓' },
];

// Suggested prompts (ChatGPT-style)
const SUGGESTED_PROMPTS = [
  'Send a welcome email to an audience',
  'Create a workflow for new signups',
  'Show me my audience groups',
  'Help me draft a newsletter',
];

const getMockResponse = (userMessage, audienceGroups) => {
  const lower = userMessage.toLowerCase();
  if (lower.includes('@') || lower.includes('audience') || lower.includes('group')) {
    const mentioned = audienceGroups.filter(g =>
      userMessage.toLowerCase().includes(g.name.toLowerCase())
    );
    if (mentioned.length > 0) {
      return `I see you're interested in the **${mentioned.map(g => g.name).join(', ')}** audience group(s). Each has ${mentioned.map(g => (g.contacts?.length ?? 0)).join(', ')} contacts. Would you like to send an email to them or create a workflow targeting these groups?`;
    }
    return `You can mention audience groups with \`@\` to reference them. For example: "Send an email to @Newsletter Subscribers". I can help you compose messages, create workflows, or analyze engagement for your audiences.`;
  }
  if (lower.includes('/send') || lower.includes('send email')) {
    return `To send an email, use \`@\` to select an audience group first. For example: "Send a welcome email to @Newsletter Subscribers". I'll guide you through composing the subject and body.`;
  }
  if (lower.includes('/help') || lower.includes('help')) {
    return `Here's what I can help with:\n\n• **@** — Mention audience groups to target them\n• **/** — Use skills like \`/send_email\`, \`/create_workflow\`, \`/get_stats\`\n• Ask me to draft emails, create workflows, or explain your metrics.`;
  }
  return `Thanks for your message! You can use \`@\` to mention audience groups and \`/\` to access skills. How can I help you today?`;
};

// Simple markdown renderer (bold, code)
const MessageContent = ({ content }) => {
  if (!content) return null;
  const elements = [];
  let lastIndex = 0;
  let key = 0;
  const re = /\*\*(.+?)\*\*|`([^`]+)`/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    if (m.index > lastIndex) {
      elements.push(<span key={key++}>{content.slice(lastIndex, m.index)}</span>);
    }
    if (m[1]) elements.push(<strong key={key++}>{m[1]}</strong>);
    else elements.push(<code key={key++} className="px-1.5 py-0.5 rounded bg-muted/80 font-mono text-xs">{m[2]}</code>);
    lastIndex = re.lastIndex;
  }
  if (lastIndex < content.length) elements.push(<span key={key}>{content.slice(lastIndex)}</span>);

  return (
    <div className="text-sm leading-relaxed whitespace-pre-wrap break-words [&_code]:inline [&_strong]:font-semibold">
      {elements.length ? elements : content}
    </div>
  );
};

// Typing indicator (ChatGPT-style dots)
const TypingIndicator = () => (
  <div className="flex gap-3">
    <div className="shrink-0 w-8 h-8 rounded-full bg-muted border border-border flex items-center justify-center">
      <Bot size={16} className="text-muted-foreground" strokeWidth={2} />
    </div>
    <div className="flex items-center gap-1 rounded-xl px-4 py-3 bg-muted/50 border border-border">
      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '0ms' }} />
      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '150ms' }} />
      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  </div>
);

// Message bubble (v0/ChatGPT style)
const MessageBubble = ({ role, content }) => {
  const [copied, setCopied] = useState(false);
  const copyToClipboard = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`group/message flex gap-3 ${role === 'user' ? 'flex-row-reverse' : ''}`}>
      <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
        role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted/80 border border-border'
      }`}>
        {role === 'user' ? (
          <span className="text-[10px] font-semibold">You</span>
        ) : (
          <Bot size={16} className="text-muted-foreground" strokeWidth={2} />
        )}
      </div>
      <div className={`flex-1 min-w-0 max-w-[85%] ${role === 'user' ? 'flex justify-end' : ''}`}>
        <div className={`inline-block rounded-2xl px-4 py-3 ${
          role === 'user'
            ? 'bg-primary text-primary-foreground rounded-br-md'
            : 'bg-muted/50 border border-border rounded-bl-md'
        }`}>
          <MessageContent content={content} />
        </div>
        {role === 'assistant' && content && (
          <button
            onClick={copyToClipboard}
            className="mt-1.5 opacity-0 group-hover/message:opacity-100 flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-opacity"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>
    </div>
  );
};

// Suggestion dropdown
const SuggestionDropdown = ({ items, onSelect, type }) => (
  <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-border bg-card shadow-2xl overflow-hidden z-20 max-h-56 overflow-y-auto">
    <div className="px-4 py-2.5 border-b border-border bg-muted/20">
      <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
        {type === 'audience' ? 'Audience groups' : 'Skills'}
      </span>
    </div>
    {items.map((item, i) => (
      <button
        key={item.id ?? item.name ?? i}
        onClick={() => onSelect(item)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/40 transition-colors text-left border-b border-border last:border-0"
      >
        {type === 'audience' ? (
          <>
            <div className="w-9 h-9 rounded-lg bg-muted/60 border border-border flex items-center justify-center shrink-0 overflow-hidden">
              {item.iconType === 'emoji' ? (
                <span className="text-base">{item.icon}</span>
              ) : item.iconType === 'url' ? (
                <img src={item.icon} className="w-full h-full object-cover" alt="" />
              ) : (
                <Users size={16} className="text-muted-foreground" strokeWidth={2} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{item.name}</p>
              <p className="text-[11px] text-muted-foreground">{(item.contacts?.length ?? 0)} contacts</p>
            </div>
            <ChevronRight size={16} className="text-muted-foreground shrink-0" strokeWidth={2} />
          </>
        ) : (
          <>
            <span className="text-xl">{item.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{item.label}</p>
              <p className="text-[11px] text-muted-foreground truncate">{item.desc}</p>
            </div>
            <span className="text-[11px] text-muted-foreground font-mono">/{item.id}</span>
          </>
        )}
      </button>
    ))}
    {items.length === 0 && (
      <div className="px-4 py-8 text-center text-sm text-muted-foreground">
        {type === 'audience' ? 'No audience groups yet' : 'No matching skills'}
      </div>
    )}
  </div>
);

export default function Agent({ onMenuClick }) {
  const { userData } = useAuth();
  const [audiences, setAudiences] = useState([]);
  const [messages, setMessages] = useState([
    { id: '1', role: 'assistant', content: `Hi! I'm your AI assistant for 0utmail. I can help you:\n\n• **Send emails** — Use \`@\` to mention audience groups\n• **Create workflows** — Type \`/\` for skills like send_email, create_workflow\n• **Get insights** — Ask about your stats and audiences\n\nWhat would you like to do?` },
  ]);
  const [input, setInput] = useState('');
  const [showAtSuggestions, setShowAtSuggestions] = useState(false);
  const [showSlashSuggestions, setShowSlashSuggestions] = useState(false);
  const [slashQuery, setSlashQuery] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!userData?.apiKey) { return; }
    const r = ref(db, `audiences/${userData.apiKey}`);
    return onValue(r, (snap) => {
      const data = snap.val();
      if (data) setAudiences(Object.entries(data).map(([id, v]) => ({ id, ...v })));
      else setAudiences([]);
    });
  }, [userData?.apiKey]);

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => { scrollToBottom(); }, [messages]);

  const insertSuggestion = (item) => {
    const trigger = showAtSuggestions ? '@' : '/';
    const pos = input.lastIndexOf(trigger);
    const before = input.slice(0, pos);
    const afterTrigger = input.slice(pos + 1);
    const queryMatch = afterTrigger.match(/^(\S*)/);
    const queryLen = queryMatch ? queryMatch[1].length : 0;
    const after = input.slice(pos + 1 + queryLen);
    const insert = showAtSuggestions ? `@${item.name}` : `/${item.id}`;
    setInput(before + insert + ' ' + after);
    setShowAtSuggestions(false);
    setShowSlashSuggestions(false);
    setSlashQuery('');
    inputRef.current?.focus();
  };

  const handleInputChange = (e) => {
    const v = e.target.value;
    setInput(v);
    const cursorPos = e.target.selectionStart ?? v.length;
    const beforeCursor = v.slice(0, cursorPos);
    const lastAt = beforeCursor.lastIndexOf('@');
    const lastSlash = beforeCursor.lastIndexOf('/');
    const textAfterAt = lastAt >= 0 ? v.slice(lastAt + 1, cursorPos) : '';
    const textAfterSlash = lastSlash >= 0 ? v.slice(lastSlash + 1, cursorPos) : '';
    const atActive = lastAt >= 0 && (lastSlash < 0 || lastAt > lastSlash) && !textAfterAt.includes(' ');
    const slashActive = lastSlash >= 0 && (lastAt < 0 || lastSlash > lastAt) && !textAfterSlash.includes(' ');
    if (atActive) {
      setShowAtSuggestions(true);
      setShowSlashSuggestions(false);
    } else if (slashActive) {
      setShowSlashSuggestions(true);
      setSlashQuery(textAfterSlash.toLowerCase());
    } else {
      setShowAtSuggestions(false);
      setShowSlashSuggestions(false);
      setSlashQuery('');
    }
  };

  const atQuery = input.includes('@') ? input.slice(input.lastIndexOf('@') + 1).trim().toLowerCase() : '';
  const filteredAudiences = atQuery === '' ? audiences : audiences.filter(a => a.name.toLowerCase().includes(atQuery));
  const filteredSkills = SKILLS.filter(s =>
    s.id.toLowerCase().includes(slashQuery) || s.label.toLowerCase().includes(slashQuery)
  );

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isSending) return;

    setInput('');
    setShowAtSuggestions(false);
    setShowSlashSuggestions(false);
    setMessages(m => [...m, { id: Date.now().toString(), role: 'user', content: text }]);
    setIsSending(true);

    await new Promise(r => setTimeout(r, 700 + Math.random() * 500));
    const reply = getMockResponse(text, audiences);
    setMessages(m => [...m, { id: (Date.now() + 1).toString(), role: 'assistant', content: reply }]);
    setIsSending(false);
  };

  const handleSuggestedPrompt = (prompt) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isWelcomeState = messages.length <= 1;

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-background">
      <DotPattern />

      <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/95 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-2 md:gap-3">
          <button onClick={onMenuClick} aria-label="Open menu" className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground rounded-lg hover:bg-accent active:bg-accent touch-manipulation">
            <Menu className="w-5 h-5" strokeWidth={2} />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Sparkles size={16} className="text-primary" strokeWidth={2} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">AI Agent</p>
              <p className="text-[10px] text-muted-foreground">Powered by 0utmail</p>
            </div>
          </div>
        </div>
      </header>

      <div className="relative z-10 flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto">
          <div className={`max-w-3xl mx-auto ${isWelcomeState ? 'py-8 md:py-12' : 'py-6 px-4 md:px-6'}`}>
            {messages.map(m => (
              <div key={m.id} className="mb-6 last:mb-0">
                <MessageBubble role={m.role} content={m.content} />
              </div>
            ))}
            {isSending && messages[messages.length - 1]?.role === 'user' && (
              <div className="mb-6">
                <TypingIndicator />
              </div>
            )}
            <div ref={messagesEndRef} />

            {/* Suggested prompts (ChatGPT/v0 style) - show when minimal messages */}
            {isWelcomeState && !isSending && messages.length <= 1 && (
              <div className="mt-10 space-y-4">
                <p className="text-sm font-medium text-muted-foreground">Suggested prompts</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SUGGESTED_PROMPTS.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestedPrompt(prompt)}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-card/50 hover:bg-muted/50 hover:border-muted-foreground/30 text-left text-sm text-foreground transition-all group"
                    >
                      <Sparkles size={14} className="text-muted-foreground group-hover:text-primary shrink-0" strokeWidth={2} />
                      <span className="truncate">{prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 p-4 md:p-6 border-t border-border bg-background/95 backdrop-blur-md">
          <div className="max-w-3xl mx-auto relative">
            {(showAtSuggestions || showSlashSuggestions) && (
              <SuggestionDropdown
                items={showAtSuggestions ? filteredAudiences : filteredSkills}
                onSelect={(item) => insertSuggestion(item)}
                type={showAtSuggestions ? 'audience' : 'skill'}
              />
            )}
            <div className="flex gap-2 rounded-2xl border border-border bg-muted/20 focus-within:border-muted-foreground/40 focus-within:bg-background transition-all p-2">
              <div className="flex shrink-0 items-center gap-0.5 pl-1">
                <button
                  type="button"
                  onClick={() => { setInput(i => i + '@'); inputRef.current?.focus(); }}
                  className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  title="Mention audience"
                >
                  <AtSign size={18} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => { setInput(i => i + '/'); inputRef.current?.focus(); }}
                  className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  title="Add skill"
                >
                  <Slash size={18} strokeWidth={2} />
                </button>
              </div>
              <textarea
                ref={inputRef}
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Message 0utmail AI…"
                className="flex-1 min-h-[48px] max-h-40 py-3 px-2 bg-transparent text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none"
                rows={1}
                disabled={isSending}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isSending}
                className="shrink-0 h-10 w-10 flex items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all touch-manipulation"
              >
                {isSending ? (
                  <Loader2 size={20} className="animate-spin" strokeWidth={2} />
                ) : (
                  <Send size={18} strokeWidth={2} />
                )}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground flex items-center gap-3">
              <span><kbd className="px-1.5 py-0.5 rounded bg-muted/50 font-mono text-[10px]">@</kbd> audiences</span>
              <span><kbd className="px-1.5 py-0.5 rounded bg-muted/50 font-mono text-[10px]">/</kbd> skills</span>
              <span>Enter to send</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
