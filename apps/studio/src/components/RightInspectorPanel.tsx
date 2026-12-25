import React from 'react';
import { Code2, SlidersHorizontal } from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { BlockInspector } from './BlockInspector';
import { CodeStudio } from './CodeStudio';
import { LabelInspector } from './LabelInspector';

export const RightInspectorPanel: React.FC = () => {
  const {
    document: doc,
    selectedBlockId,
    rightTab,
    setRightTab,
    updateDocumentMeta,
  } = useStudioStore();

  const selectedBlock =
    doc.blocks.find((b) => b.id === selectedBlockId) ?? null;

  return (
    <aside className="ts-right-panel" id="ts-right-panel">
      <div className="ts-right-tabs">
        <div className="ts-segmented" style={{ width: '100%' }}>
          <button
            id="btn-right-tab-design"
            type="button"
            className={`ts-seg-btn ${rightTab === 'design' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setRightTab('design')}
          >
            <SlidersHorizontal size={13} />
            Design
          </button>
          <button
            id="btn-right-tab-code"
            type="button"
            className={`ts-seg-btn ${rightTab === 'code' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setRightTab('code')}
          >
            <Code2 size={13} />
            Code &amp; Bytes
          </button>
        </div>
      </div>

      {rightTab === 'code' ? (
        <CodeStudio />
      ) : (
        <div className="ts-right-scroll">
          {doc.mode === 'label' ? (
            <LabelInspector />
          ) : selectedBlock ? (
            <BlockInspector block={selectedBlock} />
          ) : (
            <div className="ts-insp-section">
              <span className="ts-insp-label">Document Properties</span>
              <div className="ts-field">
                <label className="ts-field-label">Template Name</label>
                <input
                  className="ts-input"
                  value={doc.name}
                  onChange={(e) => updateDocumentMeta({ name: e.target.value })}
                />
              </div>
              <div className="ts-field-row">
                <div className="ts-field">
                  <label className="ts-field-label">Currency Symbol</label>
                  <input
                    className="ts-input"
                    value={doc.currency.symbol}
                    onChange={(e) =>
                      updateDocumentMeta({
                        currency: { ...doc.currency, symbol: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="ts-field">
                  <label className="ts-field-label">Locale</label>
                  <select
                    className="ts-select"
                    value={doc.currency.locale}
                    onChange={(e) =>
                      updateDocumentMeta({
                        currency: { ...doc.currency, locale: e.target.value },
                      })
                    }
                  >
                    <option value="id-ID">id-ID (1.250.000)</option>
                    <option value="en-US">en-US (1,250,000)</option>
                    <option value="ms-MY">ms-MY</option>
                  </select>
                </div>
              </div>
              <div className="ts-empty-state" style={{ padding: '14px 8px' }}>
                <span>Select any block on the paper or in the Layers list to edit it.</span>
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
