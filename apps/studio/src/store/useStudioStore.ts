import { create } from 'zustand';
import {
  clonePresetDocument,
  createBlankDocument,
  getPaperColumns,
  getPaperPrintableWidthMm,
  makeBlockId,
  validateDocument,
  type BlankDocumentKind,
  type LabelConfig,
  type LabelElement,
  type LabelElementType,
  type MonoBitmap,
  type PaperWidthMm,
  type FontType,
  type ReceiptBlock,
  type ThermalDocument,
} from '@thermal-studio/core';
import { loadDocumentFromHash } from '../utils/shareUrl';

const STORAGE_KEY = 'thermal-studio:doc:v1';
const MAX_HISTORY = 50;

export type ViewMode = 'paper' | 'grid';
export type LabelViewMode = 'single' | 'batch';
export type RightTab = 'design' | 'code';
export type CodeTab = 'hex' | 'tspl' | 'zpl' | 'flutter' | 'laravel' | 'js';
export type CodeGenMode = 'dynamic' | 'static';
export type MobilePane = 'layers' | 'canvas' | 'design' | 'code';

export interface ToastState {
  message: string;
  type: 'info' | 'success' | 'warning';
}

function loadInitialDocument(): ThermalDocument {
  const fromHash = loadDocumentFromHash();
  if (fromHash) return fromHash;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      const res = validateDocument(parsed);
      if (res.ok) return res.document;
    }
  } catch {
    // Ignore storage read errors
  }
  return clonePresetDocument('coffee-58');
}

let persistTimer: number | null = null;
function persistDocument(doc: ThermalDocument): void {
  if (persistTimer !== null) window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    } catch {
      // Ignore quota errors (e.g., very large uploaded photo)
    }
  }, 240);
}

function cloneDoc(doc: ThermalDocument): ThermalDocument {
  return JSON.parse(JSON.stringify(doc)) as ThermalDocument;
}

function createDefaultBlock(type: ReceiptBlock['type'], widthMm: PaperWidthMm): ReceiptBlock {
  const id = makeBlockId(type);
  switch (type) {
    case 'logo':
      return {
        id,
        type: 'logo',
        enabled: true,
        label: 'Logo / Image',
        src: '',
        dither: 'floyd-steinberg',
        threshold: 128,
        widthPx: widthMm === 80 ? 240 : 200,
        invert: false,
        align: 'center',
      };
    case 'text':
      return {
        id,
        type: 'text',
        enabled: true,
        label: 'Text Block',
        content: 'Teks baru...',
        align: 'center',
        bold: false,
        underline: false,
        invert: false,
        size: '1x1',
      };
    case 'kv':
      return {
        id,
        type: 'kv',
        enabled: true,
        label: 'Key-Value Meta',
        rows: [{ id: makeBlockId('row'), left: 'Label', right: 'Value' }],
      };
    case 'divider':
      return {
        id,
        type: 'divider',
        enabled: true,
        label: 'Divider',
        char: '-',
        blankLines: 0,
      };
    case 'items':
      return {
        id,
        type: 'items',
        enabled: true,
        label: 'Line Items',
        layout: widthMm === 80 ? 'single-line' : 'two-line',
        showHeader: true,
        items: [{ id: makeBlockId('item'), name: 'Produk Contoh', qty: 1, price: 25000 }],
      };
    case 'totals':
      return {
        id,
        type: 'totals',
        enabled: true,
        label: 'Totals & Tax',
        discount: 0,
        discountType: 'fixed',
        serviceChargeRate: 0,
        taxRate: 11,
        taxLabel: 'PPN',
        taxInclusive: false,
        serviceBeforeTax: true,
        roundingStep: 0,
        showSubtotal: true,
        paid: 50000,
        paymentLabel: 'Tunai',
        showChange: true,
      };
    case 'qr':
      return {
        id,
        type: 'qr',
        enabled: true,
        label: 'QR Code',
        value: 'https://thermalstudio.dev',
        size: 4,
        ecc: 'M',
        align: 'center',
        renderMode: 'raster',
        caption: 'Scan untuk info',
      };
    case 'barcode':
      return {
        id,
        type: 'barcode',
        enabled: true,
        label: '1D Barcode',
        value: 'INV20260001',
        format: 'CODE128',
        height: 60,
        moduleWidth: 2,
        showHri: true,
        align: 'center',
      };
    case 'cut':
      return {
        id,
        type: 'cut',
        enabled: true,
        label: 'Footer & Cut',
        footerMessage: 'Terima kasih atas kunjungan Anda!',
        footerAlign: 'center',
        feedLines: 3,
        cutMode: 'partial',
      };
  }
}

function createDefaultLabelElement(type: LabelElementType): LabelElement {
  const id = makeBlockId('le');
  switch (type) {
    case 'header':
      return { id, type, enabled: true, colSpan: 2, value: 'HEADER LABEL', align: 'center', bold: true, fontSizeMm: 3 };
    case 'divider':
      return { id, type, enabled: true, colSpan: 2, value: '' };
    case 'barcode':
      return {
        id,
        type,
        enabled: true,
        colSpan: 2,
        value: '{{barcode}}',
        barcodeFormat: 'CODE128',
        showHri: true,
        heightMm: 9,
        align: 'center',
      };
    case 'qr':
      return { id, type, enabled: true, colSpan: 1, value: '{{part_no}}', ecc: 'M', heightMm: 12, align: 'center' };
    case 'field':
    default:
      return { id, type: 'field', enabled: true, colSpan: 1, label: 'FIELD', value: 'Value', bold: false, fontSizeMm: 2.5 };
  }
}

interface StudioState {
  document: ThermalDocument;
  activePresetId: string | null;
  selectedBlockId: string | null;
  selectedLabelElementId: string | null;
  viewMode: ViewMode;
  labelViewMode: LabelViewMode;
  zoom: number;
  rightTab: RightTab;
  codeTab: CodeTab;
  codeGenMode: CodeGenMode;
  showTemplateTokens: boolean;
  mobilePane: MobilePane;
  hardwareModalOpen: boolean;
  ditheredBitmaps: Record<string, { bitmap: MonoBitmap; previewUrl: string }>;
  toast: ToastState | null;
  past: ThermalDocument[];
  future: ThermalDocument[];

  // Actions
  setMode: (mode: 'receipt' | 'label') => void;
  loadPreset: (presetId: string) => void;
  createBlank: (kind: BlankDocumentKind) => void;
  importDocument: (doc: ThermalDocument) => void;
  setPaperWidth: (widthMm: PaperWidthMm) => void;
  setPaperFont: (font: FontType) => void;
  updateDocumentMeta: (patch: Partial<Pick<ThermalDocument, 'name' | 'currency' | 'variables'>>) => void;

  selectBlock: (id: string | null) => void;
  addBlock: (type: ReceiptBlock['type']) => void;
  updateBlock: (id: string, patch: Partial<ReceiptBlock>) => void;
  removeBlock: (id: string) => void;
  duplicateBlock: (id: string) => void;
  toggleBlock: (id: string) => void;
  moveBlock: (fromIndex: number, toIndex: number) => void;

  selectLabelElement: (id: string | null) => void;
  updateLabelConfig: (patch: Partial<LabelConfig>) => void;
  addLabelElement: (type: LabelElementType) => void;
  updateLabelElement: (id: string, patch: Partial<LabelElement>) => void;
  removeLabelElement: (id: string) => void;
  toggleLabelElement: (id: string) => void;
  moveLabelElement: (fromIndex: number, toIndex: number) => void;

  setViewMode: (mode: ViewMode) => void;
  setLabelViewMode: (mode: LabelViewMode) => void;
  setZoom: (zoom: number) => void;
  setRightTab: (tab: RightTab) => void;
  setCodeTab: (tab: CodeTab) => void;
  setCodeGenMode: (mode: CodeGenMode) => void;
  setShowTemplateTokens: (show: boolean) => void;
  setMobilePane: (pane: MobilePane) => void;
  setHardwareModalOpen: (open: boolean) => void;
  setDitheredBitmap: (blockId: string, entry: { bitmap: MonoBitmap; previewUrl: string } | null) => void;
  showToast: (message: string, type?: ToastState['type']) => void;
  clearToast: () => void;

  undo: () => void;
  redo: () => void;
}

const initialDoc = loadInitialDocument();
let toastTimer: number | null = null;

export const useStudioStore = create<StudioState>((set, get) => {
  const commit = (updater: (draft: ThermalDocument) => ThermalDocument, recordHistory = true): void => {
    const prev = get().document;
    const next = updater(cloneDoc(prev));
    persistDocument(next);
    if (recordHistory) {
      const nextPast = [...get().past.slice(-MAX_HISTORY + 1), cloneDoc(prev)];
      set({ document: next, past: nextPast, future: [] });
    } else {
      set({ document: next });
    }
  };

  return {
    document: initialDoc,
    activePresetId: initialDoc.id,
    selectedBlockId: initialDoc.blocks[0]?.id ?? null,
    selectedLabelElementId: initialDoc.label.elements[0]?.id ?? null,
    viewMode: 'paper',
    labelViewMode: 'single',
    zoom: 1,
    rightTab: 'design',
    codeTab: initialDoc.mode === 'label' ? 'tspl' : 'hex',
    codeGenMode: 'dynamic',
    showTemplateTokens: false,
    mobilePane: 'canvas',
    hardwareModalOpen: false,
    ditheredBitmaps: {},
    toast: null,
    past: [],
    future: [],

    setMode: (mode) => {
      const cur = get();
      if (cur.document.mode === mode) return;
      commit((d) => {
        d.mode = mode;
        return d;
      });
      set({
        codeTab: mode === 'label' ? 'tspl' : 'hex',
        selectedBlockId: mode === 'receipt' ? get().document.blocks[0]?.id ?? null : null,
        selectedLabelElementId: mode === 'label' ? get().document.label.elements[0]?.id ?? null : null,
      });
    },

    loadPreset: (presetId) => {
      const doc = clonePresetDocument(presetId);
      persistDocument(doc);
      const nextPast = [...get().past.slice(-MAX_HISTORY + 1), cloneDoc(get().document)];
      set({
        document: doc,
        activePresetId: presetId,
        selectedBlockId: doc.blocks[0]?.id ?? null,
        selectedLabelElementId: doc.label.elements[0]?.id ?? null,
        codeTab: doc.mode === 'label' ? 'tspl' : 'hex',
        past: nextPast,
        future: [],
      });
      get().showToast(`Loaded preset: ${doc.name}`, 'success');
    },

    createBlank: (kind) => {
      const doc = createBlankDocument(kind);
      persistDocument(doc);
      const nextPast = [...get().past.slice(-MAX_HISTORY + 1), cloneDoc(get().document)];
      set({
        document: doc,
        activePresetId: null,
        ditheredBitmaps: {},
        selectedBlockId: doc.blocks[0]?.id ?? null,
        selectedLabelElementId: doc.label.elements[0]?.id ?? null,
        rightTab: 'design',
        codeTab: doc.mode === 'label' ? 'tspl' : 'hex',
        labelViewMode: 'single',
        past: nextPast,
        future: [],
      });
      const label =
        kind === 'label-70x40'
          ? 'Started blank sticker label — add fields to build your own!'
          : kind === 'receipt-starter-58'
            ? 'Started minimal POS starter receipt!'
            : `Started blank ${doc.paper.widthMm}mm receipt — add blocks to build your own!`;
      get().showToast(label, 'success');
    },

    importDocument: (doc) => {
      persistDocument(doc);
      const nextPast = [...get().past.slice(-MAX_HISTORY + 1), cloneDoc(get().document)];
      set({
        document: doc,
        activePresetId: null,
        selectedBlockId: doc.blocks[0]?.id ?? null,
        selectedLabelElementId: doc.label.elements[0]?.id ?? null,
        codeTab: doc.mode === 'label' ? 'tspl' : 'hex',
        past: nextPast,
        future: [],
      });
      get().showToast('Template JSON imported', 'success');
    },

    setPaperWidth: (widthMm) => {
      commit((d) => {
        d.paper.widthMm = widthMm;
        d.paper.printableWidthMm = getPaperPrintableWidthMm(widthMm);
        d.paper.columns = getPaperColumns(widthMm, d.paper.font);
        return d;
      });
    },

    setPaperFont: (font) => {
      commit((d) => {
        d.paper.font = font;
        d.paper.columns = getPaperColumns(d.paper.widthMm, font);
        return d;
      });
    },

    updateDocumentMeta: (patch) => {
      commit((d) => ({ ...d, ...patch }));
    },

    selectBlock: (id) => {
      set({ selectedBlockId: id });
    },

    addBlock: (type) => {
      const newBlock = createDefaultBlock(type, get().document.paper.widthMm);
      commit((d) => {
        const cutIdx = d.blocks.findIndex((b) => b.type === 'cut');
        if (type !== 'cut' && cutIdx >= 0) {
          d.blocks.splice(cutIdx, 0, newBlock);
        } else {
          d.blocks.push(newBlock);
        }
        return d;
      });
      set({ selectedBlockId: newBlock.id, rightTab: 'design' });
    },

    updateBlock: (id, patch) => {
      commit((d) => {
        d.blocks = d.blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as ReceiptBlock) : b));
        return d;
      });
    },

    removeBlock: (id) => {
      commit((d) => {
        d.blocks = d.blocks.filter((b) => b.id !== id);
        return d;
      });
      if (get().selectedBlockId === id) {
        set({ selectedBlockId: get().document.blocks[0]?.id ?? null });
      }
    },

    duplicateBlock: (id) => {
      let clonedId: string | null = null;
      commit((d) => {
        const idx = d.blocks.findIndex((b) => b.id === id);
        if (idx === -1) return d;
        const copy = JSON.parse(JSON.stringify(d.blocks[idx])) as ReceiptBlock;
        copy.id = makeBlockId(copy.type);
        clonedId = copy.id;
        d.blocks.splice(idx + 1, 0, copy);
        return d;
      });
      if (clonedId) set({ selectedBlockId: clonedId });
    },

    toggleBlock: (id) => {
      commit((d) => {
        d.blocks = d.blocks.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b));
        return d;
      });
    },

    moveBlock: (fromIndex, toIndex) => {
      if (fromIndex === toIndex) return;
      commit((d) => {
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= d.blocks.length ||
          toIndex >= d.blocks.length
        ) {
          return d;
        }
        const [item] = d.blocks.splice(fromIndex, 1);
        d.blocks.splice(toIndex, 0, item);
        return d;
      });
    },

    selectLabelElement: (id) => {
      set({ selectedLabelElementId: id });
    },

    updateLabelConfig: (patch) => {
      commit((d) => {
        d.label = { ...d.label, ...patch };
        return d;
      });
    },

    addLabelElement: (type) => {
      const el = createDefaultLabelElement(type);
      commit((d) => {
        d.label.elements.push(el);
        return d;
      });
      set({ selectedLabelElementId: el.id, rightTab: 'design' });
    },

    updateLabelElement: (id, patch) => {
      commit((d) => {
        d.label.elements = d.label.elements.map((el) => (el.id === id ? { ...el, ...patch } : el));
        return d;
      });
    },

    removeLabelElement: (id) => {
      commit((d) => {
        d.label.elements = d.label.elements.filter((el) => el.id !== id);
        return d;
      });
      if (get().selectedLabelElementId === id) {
        set({ selectedLabelElementId: get().document.label.elements[0]?.id ?? null });
      }
    },

    toggleLabelElement: (id) => {
      commit((d) => {
        d.label.elements = d.label.elements.map((el) =>
          el.id === id ? { ...el, enabled: !el.enabled } : el,
        );
        return d;
      });
    },

    moveLabelElement: (fromIndex, toIndex) => {
      if (fromIndex === toIndex) return;
      commit((d) => {
        const list = d.label.elements;
        if (fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
          return d;
        }
        const [item] = list.splice(fromIndex, 1);
        list.splice(toIndex, 0, item);
        return d;
      });
    },

    setViewMode: (viewMode) => set({ viewMode }),
    setLabelViewMode: (labelViewMode) => set({ labelViewMode }),
    setZoom: (zoom) => set({ zoom: Math.min(2, Math.max(0.5, Number(zoom.toFixed(2)))) }),
    setRightTab: (rightTab) => set({ rightTab }),
    setCodeTab: (codeTab) => set({ codeTab }),
    setCodeGenMode: (codeGenMode) => set({ codeGenMode }),
    setShowTemplateTokens: (showTemplateTokens) => set({ showTemplateTokens }),
    setMobilePane: (mobilePane) => {
      if (mobilePane === 'design') set({ mobilePane, rightTab: 'design' });
      else if (mobilePane === 'code') set({ mobilePane, rightTab: 'code' });
      else set({ mobilePane });
    },
    setHardwareModalOpen: (hardwareModalOpen) => set({ hardwareModalOpen }),

    setDitheredBitmap: (blockId, entry) => {
      set((state) => {
        const next = { ...state.ditheredBitmaps };
        if (entry === null) {
          delete next[blockId];
        } else {
          next[blockId] = entry;
        }
        return { ditheredBitmaps: next };
      });
    },

    showToast: (message, type = 'info') => {
      if (toastTimer !== null) window.clearTimeout(toastTimer);
      set({ toast: { message, type } });
      toastTimer = window.setTimeout(() => {
        set({ toast: null });
      }, 3200);
    },

    clearToast: () => set({ toast: null }),

    undo: () => {
      const { past, future, document } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      persistDocument(previous);
      set({
        document: previous,
        past: past.slice(0, -1),
        future: [cloneDoc(document), ...future.slice(0, MAX_HISTORY - 1)],
      });
    },

    redo: () => {
      const { past, future, document } = get();
      if (future.length === 0) return;
      const next = future[0];
      persistDocument(next);
      set({
        document: next,
        past: [...past, cloneDoc(document)],
        future: future.slice(1),
      });
    },
  };
});
