import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { ref, set, onValue } from 'firebase/database';
import {
  Users, Plus, UploadCloud, FileText, Table as TableIcon,
  Image as ImageIcon, Smile, ChevronRight, ChevronLeft,
  CheckCircle2, Search, Trash2, X, Download, Loader2, AlertCircle,
  Menu, LogOut, MoreHorizontal, Clock
} from 'lucide-react';

// Dot pattern (Vercel-style)
const DotPattern = () => (
  <div
    className="pointer-events-none absolute inset-0 z-0 opacity-[0.4]"
    style={{
      backgroundImage: `radial-gradient(circle at 1px 1px, hsl(var(--muted-foreground) / 0.15) 1px, transparent 0)`,
      backgroundSize: '24px 24px',
    }}
  />
);

const Toast = ({ message, type, onClose }) => {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl border ${
        type === 'error'
          ? 'bg-card border-red-500/20 text-red-600 dark:text-red-400'
          : 'bg-card border-green-500/20 text-green-600 dark:text-green-400'
      }`}>
        {type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
        <span className="text-sm font-medium">{message}</span>
        <button onClick={onClose} className="ml-2 text-muted-foreground hover:text-foreground transition-colors p-1 rounded">
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

export default function Audience({ onMenuClick }) {
  const navigate = useNavigate();
  const { userData, logout } = useAuth();

  // Layout / Auth State
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // View State: 'list' | 'create'
  const [view, setView] = useState('list');
  const [audiences, setAudiences] = useState([]);
  const [loading, setLoading] = useState(true);

  // Toast State
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // --- CREATE WIZARD STATE ---
  const [step, setStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);

  // Step 1: Group Details
  const [groupName, setGroupName] = useState('');
  const [iconType, setIconType] = useState('emoji');
  const [groupIcon, setGroupIcon] = useState('👥');

  // Step 2: Import Method
  const [importMethod, setImportMethod] = useState('manual');

  // Step 3: Data Payload
  const [columns, setColumns] = useState(['Email', 'Name', 'Phone Number', 'Class']);
  const [tableData, setTableData] = useState([{ Email: '', Name: '', 'Phone Number': '', Class: '' }]);
  const fileInputRef = useRef(null);

  // Modal State for Adding Columns
  const [isAddColOpen, setIsAddColOpen] = useState(false);
  const [newColName, setNewColName] = useState('');

  const triggerToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: 'success' }), 3000);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      console.error("Failed to log out", error);
      setIsLoggingOut(false);
    }
  };

  // --- FETCH AUDIENCES ---
  useEffect(() => {
    if (!userData?.apiKey) return;
    const audRef = ref(db, `audiences/${userData.apiKey}`);

    const unsubscribe = onValue(audRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const formatted = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setAudiences(formatted);
      } else {
        setAudiences([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userData]);

  // --- HANDLERS ---
  const resetWizard = () => {
    setStep(1);
    setGroupName('');
    setIconType('emoji');
    setGroupIcon('👥');
    setImportMethod('manual');
    setColumns(['Email', 'Name', 'Phone Number', 'Class']);
    setTableData([{ Email: '', Name: '', 'Phone Number': '', Class: '' }]);
  };

  const handleNext = () => {
    if (step === 1 && !groupName.trim()) return triggerToast('Please enter a group name.', 'error');
    if (step === 3) {
      const cleanedData = tableData.filter(row => Object.values(row).some(val => val.trim() !== ''));
      if (cleanedData.length === 0) return triggerToast('Please add at least one valid contact.', 'error');
      setTableData(cleanedData);
    }
    setStep(prev => prev + 1);
  };

  const handleSaveGroup = async () => {
    setIsSaving(true);
    try {
      const groupId = `grp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const newGroup = {
        name: groupName,
        iconType,
        icon: groupIcon,
        contacts: tableData,
        createdAt: new Date().toISOString()
      };

      await set(ref(db, `audiences/${userData.apiKey}/${groupId}`), newGroup);

      triggerToast('Audience group created successfully!', 'success');
      setView('list');
      resetWizard();
    } catch (err) {
      console.error(err);
      triggerToast('Failed to save audience group.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteGroup = async (id, e) => {
    e.stopPropagation();
    if(!window.confirm("Are you sure you want to delete this audience?")) return;
    try {
      await set(ref(db, `audiences/${userData.apiKey}/${id}`), null);
      triggerToast('Audience deleted.', 'success');
    } catch (err) {
      console.error("Delete failed", err);
      triggerToast('Failed to delete audience.', 'error');
    }
  };

  // --- MANUAL TABLE LOGIC ---
  const addRow = () => {
    const newRow = {};
    columns.forEach(col => newRow[col] = '');
    setTableData([...tableData, newRow]);
  };

  const confirmAddColumn = () => {
    const trimmed = newColName.trim();
    if (!trimmed) return triggerToast('Column name cannot be empty.', 'error');
    if (columns.includes(trimmed)) return triggerToast('Column already exists.', 'error');

    setColumns([...columns, trimmed]);
    setTableData(tableData.map(row => ({ ...row, [trimmed]: '' })));
    setNewColName('');
    setIsAddColOpen(false);
  };

  const removeColumn = (colToRemove) => {
    if (columns.length === 1) return triggerToast('You must have at least one column.', 'error');
    if (!window.confirm(`Delete column "${colToRemove}" and all its data?`)) return;

    setColumns(columns.filter(c => c !== colToRemove));
    setTableData(tableData.map(row => {
      const newRow = { ...row };
      delete newRow[colToRemove];
      return newRow;
    }));
  };

  const updateCell = (rowIndex, col, value) => {
    const newData = [...tableData];
    newData[rowIndex][col] = value;
    setTableData(newData);
  };

  const removeRow = (index) => {
    setTableData(tableData.filter((_, i) => i !== index));
  };

  // --- FILE PARSING LOGIC ---
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;

      if (file.name.endsWith('.txt')) {
        const emails = text.split('\n').map(e => e.trim()).filter(e => e);
        if (emails.length === 0) return triggerToast('Text file is empty.', 'error');
        setColumns(['Email']);
        setTableData(emails.map(email => ({ Email: email })));
        setStep(4);
      }
      else if (file.name.endsWith('.csv')) {
        const lines = text.split('\n').filter(l => l.trim() !== '');
        if(lines.length < 2) return triggerToast('CSV must have headers and at least one row.', 'error');

        const headers = lines[0].split(',').map(h => h.trim());
        const data = lines.slice(1).map(line => {
          const values = line.split(',');
          const rowObj = {};
          headers.forEach((h, i) => { rowObj[h] = values[i]?.trim() || '' });
          return rowObj;
        });

        setColumns(headers);
        setTableData(data);
        setStep(4);
      } else {
        triggerToast("Unsupported file. Please use .csv or .txt", 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // ==========================================
  // RENDER: LIST VIEW
  // ==========================================
  if (view === 'list') {
    return (
      <>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="rounded-lg border border-border bg-card p-6 w-full max-w-sm shadow-xl mx-4">
              <h3 className="text-base font-semibold text-foreground mb-1">Sign out</h3>
              <p className="text-sm text-muted-foreground mb-5">Are you sure you want to sign out?</p>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowLogoutConfirm(false)} disabled={isLoggingOut} className="px-4 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors disabled:opacity-50">Cancel</button>
                <button onClick={handleLogout} disabled={isLoggingOut} className="flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 min-w-[100px]">
                  {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Sign out'}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="relative flex-1 flex flex-col min-w-0 min-h-screen bg-background">
          <DotPattern />
          <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

          <header className="sticky top-0 z-30 flex h-14 min-h-[52px] items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 md:px-6 shrink-0 pt-[env(safe-area-inset-top)]">
            <div className="flex items-center gap-2 md:gap-3">
              <button onClick={onMenuClick} aria-label="Open menu" className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center -ml-1 text-muted-foreground hover:text-foreground rounded-md hover:bg-accent active:bg-accent touch-manipulation">
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 rounded-md border border-border bg-card/50 px-2.5 py-1">
                <Users size={14} className="text-muted-foreground" strokeWidth={2} />
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Audiences</span>
              </div>
            </div>
          </header>

          <main className="relative z-10 flex-1 overflow-y-auto px-4 md:px-6 py-6">
            <div className="w-full max-w-4xl mx-auto">
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
                <div>
                  <h1 className="text-xl font-semibold text-foreground tracking-tight">Audience Groups</h1>
                  <p className="text-sm text-muted-foreground mt-0.5">Manage your contacts and mailing lists.</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={2} />
                    <input type="text" placeholder="Search audiences…" className="w-full h-9 pl-9 pr-3 rounded-md border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
                  </div>
                  <button onClick={() => { resetWizard(); setView('create'); }} className="flex h-9 px-4 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 items-center justify-center gap-2 transition-colors touch-manipulation">
                    <Plus size={16} strokeWidth={2} /> New Group
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-40">
                  <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" strokeWidth={2} />
                </div>
              ) : audiences.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <button onClick={() => { resetWizard(); setView('create'); }} className="group flex flex-col items-center justify-center p-6 min-h-[160px] border-2 border-dashed border-border bg-muted/20 rounded-lg hover:border-muted-foreground/40 hover:bg-muted/30 transition-all touch-manipulation">
                    <div className="w-10 h-10 rounded-md bg-muted/50 border border-border flex items-center justify-center mb-3 group-hover:border-muted-foreground/30 transition-colors">
                      <Plus size={20} className="text-muted-foreground group-hover:text-foreground" strokeWidth={2} />
                    </div>
                    <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground">Create new group</span>
                  </button>

                  {audiences.map((group) => (
                    <div
                      key={group.id}
                      onClick={() => navigate(`/audience/view/${group.id}`)}
                      className="group flex flex-col justify-between p-5 min-h-[160px] rounded-lg border border-border bg-card/50 hover:border-muted-foreground/30 transition-all cursor-pointer shadow-sm"
                    >
                      <div className="flex justify-between items-start">
                        {group.iconType === 'url' ? (
                          <img src={group.icon} alt={group.name} className="w-10 h-10 rounded-md object-cover border border-border" />
                        ) : (
                          <div className="w-10 h-10 rounded-md bg-muted/50 border border-border flex items-center justify-center text-lg">
                            {group.icon}
                          </div>
                        )}
                        <button onClick={(e) => handleDeleteGroup(group.id, e)} className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                          <Trash2 size={16} strokeWidth={2} />
                        </button>
                      </div>
                      <div className="mt-auto">
                        <h3 className="text-foreground font-semibold text-base mb-1 truncate">{group.name}</h3>
                        <p className="text-muted-foreground text-sm">{group.contacts?.length || 0} contacts</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 mt-2 border-t border-border">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium text-muted-foreground border border-border bg-muted/30">
                          <Users size={12} strokeWidth={2} /> List
                        </span>
                        <span className="text-[10px] text-muted-foreground">{new Date(group.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border-2 border-dashed border-border p-10 flex flex-col items-center justify-center gap-4 text-center bg-muted/10">
                  <div className="w-12 h-12 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
                    <Users size={24} className="text-muted-foreground" strokeWidth={2} />
                  </div>
                  <div>
                    <h2 className="text-foreground font-semibold text-lg mb-1">No audiences yet</h2>
                    <p className="text-sm text-muted-foreground max-w-sm">Upload your first mailing list using CSV, TXT, or create one manually.</p>
                  </div>
                  <button onClick={() => { resetWizard(); setView('create'); }} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors touch-manipulation">
                    Create Audience <Plus size={16} strokeWidth={2} />
                  </button>
                </div>
              )}
            </div>
          </main>
        </div>
      </>
    );
  }

  return (
    <div className="relative flex-1 flex flex-col min-w-0 min-h-screen bg-background">
      <DotPattern />
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />

      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv, .txt" className="hidden" />

      {isAddColOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="rounded-lg border border-border bg-card p-6 w-full max-w-sm shadow-xl mx-4">
            <h3 className="text-base font-semibold text-foreground mb-1">Add New Column</h3>
            <p className="text-sm text-muted-foreground mb-4">Define a new data field for your audience.</p>
            <input
              type="text"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="e.g. Company, Role..."
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && confirmAddColumn()}
              className="w-full h-10 rounded-md border border-border bg-background px-4 text-sm text-foreground mb-4 focus:outline-none focus:ring-1 focus:ring-ring"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setIsAddColOpen(false)} className="px-4 py-2 rounded-md text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">Cancel</button>
              <button onClick={confirmAddColumn} className="px-4 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">Add Column</button>
            </div>
          </div>
        </div>
      )}

      <header className="flex h-14 items-center gap-4 border-b border-border px-4 md:px-6 bg-background/80 backdrop-blur-md sticky top-0 z-30 shrink-0">
        <button onClick={() => setView('list')} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
          <X className="w-5 h-5" strokeWidth={2} />
        </button>
        <div className="w-px h-5 bg-border" />
        <h1 className="text-sm font-semibold text-foreground uppercase tracking-wider">New Audience Group</h1>
        <div className="ml-auto flex items-center gap-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
          <span className={step >= 1 ? 'text-foreground' : ''}>1. Details</span>
          <span>/</span>
          <span className={step >= 2 ? 'text-foreground' : ''}>2. Method</span>
          <span>/</span>
          <span className={step >= 3 ? 'text-foreground' : ''}>3. Data</span>
          <span>/</span>
          <span className={step >= 4 ? 'text-foreground' : ''}>4. Review</span>
        </div>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto flex flex-col p-6 md:p-8">
        <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col">

          {step === 1 && (
            <div className="max-w-lg mx-auto w-full mt-6 md:mt-10">
              <h2 className="text-lg font-semibold text-foreground tracking-tight mb-1">Group Details</h2>
              <p className="text-sm text-muted-foreground mb-6">Give your audience a recognizable name and icon.</p>

              <div className="space-y-6 rounded-lg border border-border bg-card p-6">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-2">Group Name</label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g. VIP Customers, 2024 Leads..."
                    className="w-full h-10 rounded-md border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-3">Group Icon</label>
                  <div className="flex gap-1 p-1 mb-4 rounded-md border border-border bg-muted/30 w-fit">
                    <button onClick={() => setIconType('emoji')} className={`h-8 px-3 rounded text-xs font-medium transition-colors ${iconType === 'emoji' ? 'bg-background text-foreground border border-border shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                      <Smile className="w-4 h-4 inline mr-1.5" /> Emoji
                    </button>
                    <button onClick={() => setIconType('url')} className={`h-8 px-3 rounded text-xs font-medium transition-colors ${iconType === 'url' ? 'bg-background text-foreground border border-border shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                      <ImageIcon className="w-4 h-4 inline mr-1.5" /> URL
                    </button>
                  </div>

                  {iconType === 'emoji' ? (
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-md bg-muted/50 border border-border flex items-center justify-center text-xl">{groupIcon}</div>
                      <input type="text" maxLength={2} value={groupIcon} onChange={(e) => setGroupIcon(e.target.value)} placeholder="👥" className="w-16 h-10 rounded-md border border-border bg-background text-center text-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-4">
                      <img src={groupIcon} alt="Icon preview" className="w-12 h-12 rounded-md object-cover border border-border bg-muted/50" onError={(e) => e.target.src = `https://ui-avatars.com/api/?name=${groupName || 'G'}&background=27272a&color=fff`} />
                      <input type="url" value={groupIcon} onChange={(e) => setGroupIcon(e.target.value)} placeholder="https://..." className="flex-1 h-10 rounded-md border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="max-w-2xl mx-auto w-full mt-6 md:mt-10">
              <h2 className="text-lg font-semibold text-foreground tracking-tight mb-1">Import Method</h2>
              <p className="text-sm text-muted-foreground mb-6">How would you like to add contacts to this group?</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button onClick={() => { setImportMethod('manual'); handleNext(); }} className="flex flex-col items-center justify-center gap-4 p-6 rounded-lg border border-border bg-card/50 hover:border-muted-foreground/30 hover:bg-card transition-all text-center group">
                  <div className="w-12 h-12 rounded-md bg-muted/50 border border-border flex items-center justify-center group-hover:border-muted-foreground/30 transition-colors">
                    <TableIcon className="w-6 h-6 text-foreground" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-foreground">Manual Table</h3>
                    <p className="text-xs text-muted-foreground mt-1">Type or paste into a grid</p>
                  </div>
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center gap-4 p-6 rounded-lg border border-border bg-card/50 hover:border-muted-foreground/30 hover:bg-card transition-all text-center group">
                  <div className="w-12 h-12 rounded-md bg-muted/50 border border-border flex items-center justify-center group-hover:border-muted-foreground/30 transition-colors">
                    <UploadCloud className="w-6 h-6 text-foreground" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-foreground">CSV / Excel</h3>
                    <p className="text-xs text-muted-foreground mt-1">Upload a spreadsheet</p>
                  </div>
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center gap-4 p-6 rounded-lg border border-border bg-card/50 hover:border-muted-foreground/30 hover:bg-card transition-all text-center group">
                  <div className="w-12 h-12 rounded-md bg-muted/50 border border-border flex items-center justify-center group-hover:border-muted-foreground/30 transition-colors">
                    <FileText className="w-6 h-6 text-foreground" strokeWidth={2} />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-foreground">Raw Text</h3>
                    <p className="text-xs text-muted-foreground mt-1">Upload a .txt (emails)</p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {step === 3 && importMethod === 'manual' && (
            <div className="w-full flex-1 flex flex-col">
              <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground tracking-tight mb-1">Data Editor</h2>
                  <p className="text-sm text-muted-foreground">Fill in your audience data below.</p>
                </div>
                <button onClick={() => setIsAddColOpen(true)} className="h-9 px-4 text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 rounded-md transition-colors self-start sm:self-auto">
                  <Plus size={16} strokeWidth={2} /> Add Column
                </button>
              </div>

              <div className="w-full flex-1 overflow-x-auto rounded-lg border border-border bg-card">
                <table className="w-full text-left min-w-[600px] border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="w-12 border-r border-border sticky left-0 bg-muted/30 z-10" />
                      {columns.map((col, i) => (
                        <th key={i} className="group h-10 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wider border-r border-border last:border-0 whitespace-nowrap relative">
                          {col}
                          <button onClick={() => removeColumn(col)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-red-500 rounded transition-colors" title="Delete Column">
                            <Trash2 size={14} strokeWidth={2} />
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {tableData.map((row, rowIndex) => (
                      <tr key={rowIndex} className="group hover:bg-muted/20 transition-colors">
                        <td className="w-12 text-center border-r border-border sticky left-0 bg-background group-hover:bg-muted/20 z-10">
                          <button onClick={() => removeRow(rowIndex)} className="p-1.5 text-muted-foreground hover:text-red-500 transition-colors rounded">
                            <X size={16} strokeWidth={2} />
                          </button>
                        </td>
                        {columns.map((col) => (
                          <td key={col} className="p-0 border-r border-border last:border-0">
                            <input type="text" value={row[col] || ''} onChange={(e) => updateCell(rowIndex, col, e.target.value)} className="w-full h-11 bg-transparent px-4 text-sm text-foreground placeholder:text-muted-foreground focus:bg-muted/20 focus:outline-none" placeholder="..." />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button onClick={addRow} className="mt-4 h-11 text-sm font-medium text-muted-foreground hover:text-foreground flex items-center justify-center gap-2 w-full border-2 border-dashed border-border rounded-lg bg-muted/10 hover:bg-muted/20 transition-all">
                <Plus size={16} strokeWidth={2} /> Add Row
              </button>
            </div>
          )}

          {step === 4 && (
            <div className="max-w-lg mx-auto w-full mt-6 md:mt-10 text-center">
              <div className="w-14 h-14 bg-green-500/10 rounded-lg flex items-center justify-center mx-auto mb-4 border border-green-500/20">
                <CheckCircle2 className="w-7 h-7 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-lg font-semibold text-foreground tracking-tight mb-1">Ready to save</h2>
              <p className="text-sm text-muted-foreground mb-6">You are about to save <strong className="text-foreground">{tableData.length}</strong> contacts to <strong className="text-foreground">{groupName}</strong>.</p>

              <div className="rounded-lg border border-border bg-card p-4 flex items-center gap-4 text-left mb-6">
                {iconType === 'url' ? (
                  <img src={groupIcon} alt="" className="w-12 h-12 rounded-md object-cover border border-border" />
                ) : (
                  <div className="w-12 h-12 rounded-md bg-muted/50 border border-border flex items-center justify-center text-xl">{groupIcon}</div>
                )}
                <div>
                  <h4 className="text-foreground font-semibold text-base">{groupName}</h4>
                  <p className="text-muted-foreground text-xs mt-0.5">{columns.length} fields mapped</p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-auto pt-8 flex justify-between items-center w-full">
            {step > 1 ? (
              <button onClick={() => setStep(prev => prev - 1)} className="h-10 px-4 flex items-center gap-2 rounded-md border border-border bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors text-sm font-medium">
                <ChevronLeft size={16} strokeWidth={2} /> Back
              </button>
            ) : <div />}

            {step < 4 && step !== 2 ? (
              <button onClick={handleNext} className="h-10 px-4 flex items-center gap-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
                Continue <ChevronRight size={16} strokeWidth={2} />
              </button>
            ) : step === 4 ? (
              <button onClick={handleSaveGroup} disabled={isSaving} className="h-10 px-4 flex items-center gap-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50">
                {isSaving ? <Loader2 size={16} className="animate-spin" strokeWidth={2} /> : <><Download size={16} strokeWidth={2} /> Save Group</>}
              </button>
            ) : <div />}
          </div>

        </div>
      </main>
    </div>
  );
}
