import React, { useEffect } from 'react';
import { CanvasStage } from './components/CanvasStage';
import { HardwarePrintModal } from './components/HardwarePrintModal';
import { LeftLayersPanel } from './components/LeftLayersPanel';
import { PrintPortal } from './components/PrintPortal';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import { TopToolbar } from './components/TopToolbar';
import { useStudioStore, type MobilePane } from './store/useStudioStore';
import { triggerDirectPrint } from './utils/printSheet';

export const App: React.FC = () => {
  const {
    document: doc,
    mobilePane,
    toast,
    setMobilePane,
    selectBlock,
    selectLabelElement,
    undo,
    redo,
  } = useStudioStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !inInput) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y' && !inInput) {
        e.preventDefault();
        redo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        triggerDirectPrint(doc);
      } else if (e.key === 'Escape') {
        selectBlock(null);
        selectLabelElement(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, undo, redo, selectBlock, selectLabelElement]);

  return (
    <>
      <div className="ts-app" data-mobile-pane={mobilePane}>
        <TopToolbar />

        <nav className="ts-mobile-tabs" aria-label="Workspace panes">
          <div className="ts-segmented compact">
            {(
              [
                { id: 'layers', label: 'Layers' },
                { id: 'canvas', label: 'Canvas' },
                { id: 'design', label: 'Design' },
                { id: 'code', label: 'Code' },
              ] as Array<{ id: MobilePane; label: string }>
            ).map((pane) => (
              <button
                key={pane.id}
                id={`mobile-tab-${pane.id}`}
                type="button"
                className={`ts-seg-btn ${mobilePane === pane.id ? 'active' : ''}`}
                onClick={() => setMobilePane(pane.id)}
              >
                {pane.label}
              </button>
            ))}
          </div>
        </nav>

        <div className="ts-workspace">
          <LeftLayersPanel />
          <CanvasStage />
          <RightInspectorPanel />
        </div>
      </div>

      <HardwarePrintModal />
      <PrintPortal />

      {toast && (
        <div className={`ts-toast ${toast.type}`} role="status" id="ts-toast">
          {toast.message}
        </div>
      )}
    </>
  );
};
