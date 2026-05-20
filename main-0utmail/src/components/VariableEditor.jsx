import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

const CHIP_CLASS =
  'inline-flex items-center px-1.5 py-0.5 rounded border border-emerald-500/50 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-medium text-[11px] font-mono mx-0.5 align-baseline cursor-default';

// Renders a string with {variable} parts as chips (for preview only)
export function VariablePreview({ value, className = '' }) {
  if (value == null || value === '') return <span className={className}>&nbsp;</span>;
  const parts = value.split(/\{([^}]+)\}/g);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className={CHIP_CLASS}>
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </span>
  );
}

// Serialize contenteditable content to value string with {VarName}
function serializeEl(el) {
  if (!el) return '';
  let out = '';
  const walk = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.textContent;
      return;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node;
      if (el.getAttribute?.('data-var')) {
        out += `{${el.getAttribute('data-var')}}`;
        return;
      }
      el.childNodes.forEach(walk);
    }
  };
  el.childNodes.forEach(walk);
  return out;
}

// Build DOM from value string (text + chip spans)
const CHIP_CLASS_NAME = 'var-chip';

function valueToHtml(value) {
  if (value == null || value === '') return '';
  const parts = (value || '').split(/\{([^}]+)\}/g);
  return parts
    .map((part, i) => {
      if (i % 2 === 1) {
        return `<span data-var="${part}" contenteditable="false" class="${CHIP_CLASS_NAME}">${part}</span>`;
      }
      return part.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    })
    .join('');
}

// Get caret position in viewport (for dropdown placement)
function getCaretRect() {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0).cloneRange();
  const rect = range.getBoundingClientRect();
  return { top: rect.top, left: rect.left, bottom: rect.bottom, height: rect.height };
}

export function VariableField({
  value,
  onChange,
  variables = [],
  multiline = false,
  placeholder = '',
  label = '',
  htmlMode = false,
  minHeight = 120,
}) {
  const editorRef = useRef(null);
  const dropdownRef = useRef(null);
  const [showAt, setShowAt] = useState(false);
  const [atQuery, setAtQuery] = useState('');
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const atRangeRef = useRef(null);
  const isComposingRef = useRef(false);

  const filterVars = useCallback(() => {
    const q = atQuery.toLowerCase();
    return variables.filter((v) => v.toLowerCase().includes(q)).slice(0, 10);
  }, [atQuery, variables]);

  const filteredVars = filterVars();

  const closeDropdown = useCallback(() => {
    setShowAt(false);
    setAtQuery('');
    setSelectedIndex(0);
    atRangeRef.current = null;
  }, []);

  const insertChipAtRange = useCallback(
    (varName) => {
      const el = editorRef.current;
      if (!el) return;
      const range = atRangeRef.current;
      if (range) {
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
      const sel = window.getSelection();
      if (!sel.rangeCount) return;
      const rangeToUse = sel.getRangeAt(0);
      const chip = document.createElement('span');
      chip.setAttribute('data-var', varName);
      chip.setAttribute('contenteditable', 'false');
      chip.className = CHIP_CLASS + ' var-chip';
      chip.textContent = varName;
      rangeToUse.deleteContents();
      rangeToUse.insertNode(chip);
      rangeToUse.setStartAfter(chip);
      rangeToUse.setEndAfter(chip);
      sel.removeAllRanges();
      sel.addRange(rangeToUse);
      const newValue = serializeEl(el);
      onChange(newValue);
      closeDropdown();
      el.focus();
    },
    [onChange, closeDropdown]
  );

  useEffect(() => {
    if (!showAt) return;
    const rect = getCaretRect();
    if (rect) {
      const dropdownHeight = Math.min(filteredVars.length * 36 + 16, 280);
      setDropdownPos({
        top: rect.top - dropdownHeight - 4,
        left: rect.left,
      });
    }
  }, [showAt, atQuery, filteredVars.length]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [atQuery]);

  useEffect(() => {
    if (!showAt) return;
    const onDocClick = (e) => {
      if (dropdownRef.current?.contains(e.target) || editorRef.current?.contains(e.target)) return;
      closeDropdown();
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showAt, closeDropdown]);

  const syncFromValue = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const next = value ?? '';
    const nextHtml = valueToHtml(next);
    const current = serializeEl(el);
    if (current !== next) {
      el.innerHTML = nextHtml || '';
      if (!nextHtml && placeholder) el.setAttribute('data-placeholder', placeholder);
      else el.removeAttribute('data-placeholder');
    }
  }, [value, placeholder]);

  useEffect(() => {
    syncFromValue();
  }, [value]);

  const handleInput = useCallback(() => {
    if (isComposingRef.current) return;
    const el = editorRef.current;
    if (!el) return;
    const newValue = serializeEl(el);
    if (el.innerHTML === '' && placeholder) el.setAttribute('data-placeholder', placeholder);
    else el.removeAttribute('data-placeholder');
    onChange(newValue);
  }, [onChange, placeholder]);

  const handleKeyDown = useCallback(
    (e) => {
      if (showAt) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeDropdown();
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedIndex((i) => (i + 1) % Math.max(1, filteredVars.length));
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedIndex((i) => (i - 1 + filteredVars.length) % Math.max(1, filteredVars.length));
          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          if (filteredVars[selectedIndex]) insertChipAtRange(filteredVars[selectedIndex]);
          return;
        }
        if (e.key === 'Backspace') {
          setAtQuery((q) => q.slice(0, -1));
          e.preventDefault();
          return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (/[a-zA-Z0-9_]/.test(e.key)) {
            setAtQuery((q) => q + e.key);
            e.preventDefault();
            return;
          }
          if (e.key === ' ') {
            setAtQuery((q) => q + ' ');
            e.preventDefault();
            return;
          }
        }
      }

      if (e.key === '@' && variables.length > 0) {
        e.preventDefault();
        const sel = window.getSelection();
        if (!sel.rangeCount || !editorRef.current?.contains(sel.anchorNode)) return;
        const range = sel.getRangeAt(0).cloneRange();
        atRangeRef.current = range;
        setAtQuery('');
        setShowAt(true);
        setSelectedIndex(0);
        requestAnimationFrame(() => {
          const rect = getCaretRect();
          if (rect) setDropdownPos({ top: rect.top - 200, left: rect.left });
        });
      }
    },
    [
      showAt,
      filteredVars,
      selectedIndex,
      variables.length,
      closeDropdown,
      insertChipAtRange,
    ]
  );

  const handlePaste = useCallback((e) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    document.execCommand('insertText', false, text);
  }, []);

  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
          {label}
        </label>
      )}
      <div className="relative">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onCompositionStart={() => (isComposingRef.current = true)}
          onCompositionEnd={() => (isComposingRef.current = false)}
          className={`w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring font-normal overflow-auto transition-colors ${
            multiline ? 'min-h-[180px] leading-relaxed bg-muted/20 border-border/80 focus:bg-background' : 'min-h-[40px]'
          }`}
          data-placeholder={placeholder}
          style={{
            // placeholder styling when empty
          }}
        />
        <style>{`
          [data-placeholder]:empty::before {
            content: attr(data-placeholder);
            color: hsl(var(--muted-foreground) / 0.6);
          }
          .var-chip {
            display: inline-flex;
            align-items: center;
            padding: 2px 6px;
            border-radius: 4px;
            border: 1px solid rgba(16, 185, 129, 0.5);
            background: rgba(16, 185, 129, 0.2);
            color: rgb(5 150 105);
            font-weight: 500;
            font-size: 11px;
            font-family: ui-monospace, monospace;
            margin: 0 2px;
            vertical-align: baseline;
            cursor: default;
            -webkit-user-select: none;
            user-select: none;
          }
          .dark .var-chip {
            color: rgb(52 211 153);
          }
        `}</style>

        {showAt &&
          createPortal(
            <div
              ref={dropdownRef}
              className="fixed z-[100] py-1 rounded-lg border border-border bg-card shadow-xl min-w-[160px] max-h-[280px] overflow-y-auto"
              style={{
                top: dropdownPos.top,
                left: dropdownPos.left,
              }}
            >
              {filteredVars.length === 0 ? (
                <div className="px-3 py-2 text-xs text-muted-foreground">No match</div>
              ) : (
                filteredVars.map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      insertChipAtRange(v);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2 transition-colors ${
                      i === selectedIndex ? 'bg-accent text-foreground' : 'text-foreground hover:bg-accent/80'
                    }`}
                  >
                    <span className={CHIP_CLASS}>{v}</span>
                  </button>
                ))
              )}
            </div>,
            document.body
          )}
      </div>
      {variables.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground mr-1">Insert:</span>
          {variables.map((v) => (
            <button
              key={v}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                editorRef.current?.focus();
                const sel = window.getSelection();
                if (sel.rangeCount && editorRef.current?.contains(sel.anchorNode)) {
                  atRangeRef.current = sel.getRangeAt(0).cloneRange();
                  insertChipAtRange(v);
                } else {
                  const el = editorRef.current;
                  if (el) {
                    el.focus();
                    const range = document.createRange();
                    range.selectNodeContents(el);
                    range.collapse(true);
                    atRangeRef.current = range;
                    insertChipAtRange(v);
                  }
                }
              }}
              className="inline-flex items-center px-2 py-0.5 rounded border border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono hover:bg-emerald-500/20 transition-colors"
            >
              @{v}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
