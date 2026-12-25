import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Grid3X3,
  Layers,
  Minus,
  Plus,
  ScrollText,
  Square,
} from 'lucide-react';
import {
  collectDocumentWarnings,
  encodeEscPos,
  encodeTspl,
  expandLabelBatch,
  getPaperColumns,
  getPaperEffectiveWidthPx,
} from '@thermal-studio/core';
import { useStudioStore } from '../store/useStudioStore';
import { LabelArtboard } from './LabelArtboard';
import { ReceiptPaper } from './ReceiptPaper';

export const CanvasStage: React.FC = () => {
  const {
    document: doc,
    viewMode,
    labelViewMode,
    zoom,
    showTemplateTokens,
    ditheredBitmaps,
    setViewMode,
    setLabelViewMode,
    setZoom,
    selectBlock,
    selectLabelElement,
    showToast,
  } = useStudioStore();

  const bitmapMap = useMemo(() => {
    const out: Record<string, (typeof ditheredBitmaps)[string]['bitmap']> = {};
    for (const [k, v] of Object.entries(ditheredBitmaps)) {
      out[k] = v.bitmap;
    }
    return out;
  }, [ditheredBitmaps]);

  const metrics = useMemo(() => {
    if (doc.mode === 'label') {
      const tspl = encodeTspl(doc.label);
      const count = expandLabelBatch(doc.label).length;
      return {
        labelCount: count,
        summary: `${doc.label.widthMm}×${doc.label.heightMm}mm • ${count} label(s) • ${tspl.totalBytes} B TSPL`,
        warnings: [],
      };
    }
    const cols = getPaperColumns(doc.paper.widthMm, doc.paper.font);
    const px = getPaperEffectiveWidthPx(doc.paper.widthMm);
    const enc = encodeEscPos(doc, { bitmaps: bitmapMap, preserveVariables: showTemplateTokens });
    const warnings = collectDocumentWarnings(doc, showTemplateTokens);
    return {
      labelCount: 0,
      summary: `${doc.paper.widthMm}mm • ${px}px • ${cols} col • ${enc.totalBytes} B`,
      warnings,
    };
  }, [doc, bitmapMap, showTemplateTokens]);

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom(zoom + delta);
    }
  };

  return (
    <main className="ts-canvas-stage" id="ts-canvas-stage" onWheel={handleWheel}>
      {/* Floating Canvas Pills */}
      <div className="ts-canvas-top-pills">
        {doc.mode === 'receipt' ? (
          <div className="ts-float-pill">
            <div className="ts-segmented compact" style={{ border: 'none', background: 'transparent', padding: 0 }}>
              <button
                id="btn-view-paper"
                type="button"
                className={`ts-seg-btn ${viewMode === 'paper' ? 'active' : ''}`}
                onClick={() => setViewMode('paper')}
              >
                <ScrollText size={12} />
                Paper
              </button>
              <button
                id="btn-view-grid"
                type="button"
                className={`ts-seg-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <Grid3X3 size={12} />
                Column Grid
              </button>
            </div>
          </div>
        ) : (
          <div className="ts-float-pill">
            <div className="ts-segmented compact" style={{ border: 'none', background: 'transparent', padding: 0 }}>
              <button
                id="btn-label-single"
                type="button"
                className={`ts-seg-btn ${labelViewMode === 'single' ? 'active' : ''}`}
                onClick={() => setLabelViewMode('single')}
              >
                <Square size={12} />
                Single
              </button>
              <button
                id="btn-label-batch"
                type="button"
                className={`ts-seg-btn ${labelViewMode === 'batch' ? 'active' : ''}`}
                onClick={() => setLabelViewMode('batch')}
              >
                <Layers size={12} />
                Batch Grid ({metrics.labelCount})
              </button>
            </div>
          </div>
        )}

        <div className="ts-float-pill">
          <button
            id="btn-zoom-out"
            type="button"
            className="ts-icon-btn sm"
            onClick={() => setZoom(zoom - 0.15)}
            title="Zoom out"
          >
            <Minus size={12} />
          </button>
          <button
            id="btn-zoom-reset"
            type="button"
            className="ts-btn ghost"
            style={{ height: 22, padding: '0 6px', fontSize: 11, fontFamily: 'var(--ts-font-mono)' }}
            onClick={() => setZoom(1)}
            title="Reset zoom to 100%"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            id="btn-zoom-in"
            type="button"
            className="ts-icon-btn sm"
            onClick={() => setZoom(zoom + 0.15)}
            title="Zoom in"
          >
            <Plus size={12} />
          </button>
        </div>

        <div className="ts-float-pill info ts-hide-mobile" id="ts-canvas-metrics">
          {metrics.summary}
        </div>

        {metrics.warnings.length > 0 && (
          <button
            id="btn-cp437-warning"
            type="button"
            className="ts-float-pill warn"
            onClick={() => showToast(metrics.warnings[0].message, 'warning')}
            title={metrics.warnings.map((w) => w.message).join('\n')}
          >
            <AlertTriangle size={12} />
            {metrics.warnings.length} alert{metrics.warnings.length > 1 ? 's' : ''}
          </button>
        )}
      </div>

      {/* Interactive Matte Daylight Workspace */}
      <div
        className="ts-canvas-scroll"
        onClick={() => {
          if (doc.mode === 'receipt') selectBlock(null);
          else selectLabelElement(null);
        }}
      >
        <div
          className="ts-canvas-zoom-box"
          style={{ transform: `scale(${zoom})` }}
        >
          {doc.mode === 'receipt' ? <ReceiptPaper /> : <LabelArtboard />}
        </div>
      </div>

      <div className="ts-canvas-bottom-hint">
        Click any element to inspect • Ctrl+Scroll zoom • Ctrl+Z undo • 100% browser-native simulation
      </div>
    </main>
  );
};
