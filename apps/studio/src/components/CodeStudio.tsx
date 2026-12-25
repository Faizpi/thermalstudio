import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  encodeEscPos,
  encodeTspl,
  encodeZpl,
  generateFlutterCode,
  generateJavaScriptCode,
  generateLaravelCode,
} from '@thermal-studio/core';
import { useStudioStore, type CodeTab } from '../store/useStudioStore';

export const CodeStudio: React.FC = () => {
  const {
    document: doc,
    codeTab,
    codeGenMode,
    ditheredBitmaps,
    showTemplateTokens,
    setCodeTab,
    setCodeGenMode,
    showToast,
  } = useStudioStore();

  const [hexView, setHexView] = useState<'annotated' | 'raw'>('annotated');
  const [copied, setCopied] = useState(false);

  const tabs: Array<{ id: CodeTab; label: string }> =
    doc.mode === 'label'
      ? [
          { id: 'tspl', label: 'TSPL2' },
          { id: 'zpl', label: 'ZPL II' },
          { id: 'flutter', label: 'Flutter' },
          { id: 'laravel', label: 'Laravel' },
          { id: 'js', label: 'JS / React' },
        ]
      : [
          { id: 'hex', label: 'ESC/POS' },
          { id: 'flutter', label: 'Flutter' },
          { id: 'laravel', label: 'Laravel' },
          { id: 'js', label: 'JS / React' },
        ];

  const activeTab: CodeTab = tabs.some((t) => t.id === codeTab) ? codeTab : tabs[0].id;

  const bitmapMap = useMemo(() => {
    const out: Record<string, (typeof ditheredBitmaps)[string]['bitmap']> = {};
    for (const [k, v] of Object.entries(ditheredBitmaps)) out[k] = v.bitmap;
    return out;
  }, [ditheredBitmaps]);

  const escpos = useMemo(
    () =>
      doc.mode === 'receipt'
        ? encodeEscPos(doc, { bitmaps: bitmapMap, preserveVariables: showTemplateTokens })
        : null,
    [doc, bitmapMap, showTemplateTokens],
  );

  const tspl = useMemo(() => (doc.mode === 'label' ? encodeTspl(doc.label) : null), [doc]);
  const zpl = useMemo(() => (doc.mode === 'label' ? encodeZpl(doc.label) : null), [doc]);

  const generated = useMemo(() => {
    switch (activeTab) {
      case 'hex':
        return {
          code: escpos?.hex ?? '',
          filename: `${doc.id}.bin`,
          installHint: `${escpos?.totalBytes ?? 0} bytes • Valid ESC/POS binary`,
          isBinary: true,
        };
      case 'tspl':
        return {
          code: tspl?.script ?? '',
          filename: `${doc.id}.tspl`,
          installHint: `${tspl?.labelCount ?? 1} label(s) • ${tspl?.totalBytes ?? 0} B • Xprinter/TSC/Argox`,
          isBinary: false,
        };
      case 'zpl':
        return {
          code: zpl?.script ?? '',
          filename: `${doc.id}.zpl`,
          installHint: `${zpl?.labelCount ?? 1} label(s) • ${zpl?.totalBytes ?? 0} B • Zebra ZPL II`,
          isBinary: false,
        };
      case 'flutter':
        return {
          code: generateFlutterCode(doc, codeGenMode),
          filename: doc.mode === 'label' ? 'label_printer.dart' : 'thermal_receipt.dart',
          installHint:
            doc.mode === 'label'
              ? 'Send Uint8List via BT SPP / TCP 9100'
              : 'pub add esc_pos_utils_plus',
          isBinary: false,
        };
      case 'laravel':
        return {
          code: generateLaravelCode(doc, codeGenMode),
          filename: doc.mode === 'label' ? 'ThermalLabelPrinter.php' : 'ThermalReceiptPrinter.php',
          installHint:
            doc.mode === 'label'
              ? 'Raw socket TCP 9100 / spooler'
              : 'composer require mike42/escpos-php',
          isBinary: false,
        };
      case 'js':
        return {
          code: generateJavaScriptCode(doc, codeGenMode),
          filename: doc.mode === 'label' ? 'printLabels.ts' : 'printReceipt.ts',
          installHint: 'npm install @thermal-studio/core',
          isBinary: false,
        };
    }
  }, [activeTab, doc, escpos, tspl, zpl, codeGenMode]);

  const handleCopy = async (text?: string) => {
    try {
      await navigator.clipboard.writeText(text ?? generated.code);
      setCopied(true);
      showToast(text ? 'Base64 copied' : 'Copied to clipboard', 'success');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast('Copy failed — select text manually', 'warning');
    }
  };

  const handleDownload = () => {
    if (generated.isBinary && escpos) {
      const blob = new Blob([escpos.bytes.slice()], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = generated.filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${generated.filename}`, 'success');
      return;
    }
    const blob = new Blob([generated.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = generated.filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${generated.filename}`, 'success');
  };

  const isCodeLang = activeTab === 'flutter' || activeTab === 'laravel' || activeTab === 'js';

  return (
    <div className="ts-code-wrap" id="ts-code-studio">
      <div className="ts-code-toolbar">
        <div className="ts-segmented compact" style={{ width: '100%' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`code-tab-${tab.id}`}
              type="button"
              className={`ts-seg-btn ${activeTab === tab.id ? 'active' : ''}`}
              style={{ flex: 1, padding: '0 4px', fontSize: 10.5 }}
              onClick={() => setCodeTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="ts-code-subbar">
          {activeTab === 'hex' ? (
            <div className="ts-segmented compact">
              <button
                type="button"
                className={`ts-seg-btn ${hexView === 'annotated' ? 'active' : ''}`}
                onClick={() => setHexView('annotated')}
              >
                Annotated
              </button>
              <button
                type="button"
                className={`ts-seg-btn ${hexView === 'raw' ? 'active' : ''}`}
                onClick={() => setHexView('raw')}
              >
                Raw Hex
              </button>
            </div>
          ) : isCodeLang ? (
            <div className="ts-segmented compact">
              <button
                id="btn-codegen-dynamic"
                type="button"
                className={`ts-seg-btn ${codeGenMode === 'dynamic' ? 'active' : ''}`}
                onClick={() => setCodeGenMode('dynamic')}
              >
                Dynamic POS
              </button>
              <button
                id="btn-codegen-static"
                type="button"
                className={`ts-seg-btn ${codeGenMode === 'static' ? 'active' : ''}`}
                onClick={() => setCodeGenMode('static')}
              >
                Static
              </button>
            </div>
          ) : (
            <span className="ts-pill-tag">{activeTab.toUpperCase()}</span>
          )}

          <div style={{ display: 'flex', gap: 4 }}>
            <button
              id="btn-code-copy"
              type="button"
              className="ts-btn"
              style={{ height: 24, padding: '0 8px', fontSize: 11 }}
              onClick={() => void handleCopy()}
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              id="btn-code-download"
              type="button"
              className="ts-btn"
              style={{ height: 24, padding: '0 8px', fontSize: 11 }}
              onClick={handleDownload}
            >
              <Download size={12} />
              {generated.isBinary ? '.bin' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'hex' && hexView === 'annotated' && escpos ? (
        <div className="ts-hex-list">
          {escpos.segments.map((seg, idx) => (
            <div key={idx} className="ts-hex-seg">
              <div className="ts-hex-seg-head">
                <span className="ts-hex-badge">{seg.label}</span>
                <span className="ts-hex-desc">{seg.description}</span>
                <span style={{ fontFamily: 'var(--ts-font-mono)', fontSize: 10, color: 'var(--ts-text-tertiary)' }}>
                  {seg.bytes.length} B
                </span>
              </div>
              <div className="ts-hex-bytes">{seg.hex}</div>
            </div>
          ))}
        </div>
      ) : (
        <pre className="ts-code-pre">{generated.code}</pre>
      )}

      <div className="ts-code-footer">
        <span style={{ fontFamily: 'var(--ts-font-mono)', fontSize: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {generated.installHint}
        </span>
        {activeTab === 'hex' && escpos && (
          <button
            type="button"
            className="ts-chip"
            onClick={() => void handleCopy(escpos.base64)}
          >
            Copy Base64
          </button>
        )}
      </div>
    </div>
  );
};
