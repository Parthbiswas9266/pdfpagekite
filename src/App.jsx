import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Minimize2 } from 'lucide-react';
import KiteSkyCanvas from './components/KiteSkyCanvas.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import Dropzone from './components/Dropzone.jsx';
import ConvertPanel from './components/ConvertPanel.jsx';
import CompressPanel from './components/CompressPanel.jsx';

export default function App() {
  const [mode, setMode] = useState('convert'); // 'convert' | 'compress'
  const [activeFile, setActiveFile] = useState(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const hiddenFileInputRef = useRef(null);

  // Global keyboard shortcuts: Ctrl/Cmd + O to open file, Esc to reset
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        hiddenFileInputRef.current?.click();
      } else if (e.key === 'Escape' && activeFile && !isCompressing) {
        setActiveFile(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFile, isCompressing]);

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 20px 68px',
        overflowX: 'hidden',
      }}
    >
      {/* Hidden Global File Input for Ctrl+O Shortcut */}
      <input
        ref={hiddenFileInputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            setActiveFile(e.target.files[0]);
            e.target.value = '';
          }
        }}
      />

      {/* Full-Viewport Open Sky + ~66 Flying Festival Kites + Sky Wind Pill */}
      <KiteSkyCanvas isCompressing={isCompressing} />

      {/* Centered Framed Desktop Studio Window */}
      <main
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '960px',
          minHeight: '560px',
          backgroundColor: 'var(--bg-glass)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderRadius: 'var(--radius-window)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-window)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Minimal Top Header — Only PDFPageKite Logo */}
          <header
            style={{
              padding: '20px 36px',
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'rgba(255, 255, 255, 0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
        }}
        >
          <BrandLogo size={32} />
        </header>

        {/* Main Workbench Body */}
        <div
          style={{
            flex: 1,
            padding: '34px 36px 38px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '26px',
          }}
        >
          {/* Hero Title + Privacy Line + Dual-Mode Segmented Switcher */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div>
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.65rem',
                  fontWeight: 700,
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                  lineHeight: 1.15,
                  marginBottom: '6px',
                }}
              >
                Local Document Workbench
              </h1>
              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'var(--text-secondary)',
                  fontWeight: 500,
                }}
              >
                Zero server storage - Your data remains Yours
              </p>
            </div>

            {/* Hardware-Style Dual-Mode Switcher */}
            <div
              role="tablist"
              aria-label="Workbench Mode"
              style={{
                display: 'inline-flex',
                padding: '4px',
                borderRadius: '11px',
                backgroundColor: 'var(--bg-surface-muted)',
                border: '1px solid var(--border-subtle)',
                gap: '4px',
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'convert'}
                onClick={() => setMode('convert')}
                className="tactile-item"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: mode === 'convert' ? 'var(--border-subtle)' : 'transparent',
                  backgroundColor: mode === 'convert' ? 'var(--bg-surface)' : 'transparent',
                  color: mode === 'convert' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                }}
              >
                <RefreshCw size={15} />
                Convert Format
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mode === 'compress'}
                onClick={() => setMode('compress')}
                className="tactile-item"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: mode === 'compress' ? 'var(--border-subtle)' : 'transparent',
                  backgroundColor: mode === 'compress' ? 'var(--bg-surface)' : 'transparent',
                  color: mode === 'compress' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-body)',
                }}
              >
                <Minimize2 size={15} />
                Compress File
              </button>
            </div>
          </div>

          {/* Active Workspace View */}
          {!activeFile ? (
            <Dropzone mode={mode} onFileSelect={(file) => setActiveFile(file)} />
          ) : mode === 'convert' ? (
            <ConvertPanel file={activeFile} onReset={() => setActiveFile(null)} />
          ) : (
            <CompressPanel
              file={activeFile}
              onReset={() => setActiveFile(null)}
              onCompressingChange={setIsCompressing}
            />
          )}
        </div>

        {/* Streamlined Footer */}
        <footer
          style={{
            padding: '14px 28px',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'rgba(255, 255, 255, 0.68)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              color: 'var(--text-primary)',
            }}
          >
            PDFPageKite
          </span>

          <span>© 2026 PDFPageKite. All rights reserved.</span>

          <span
            className="tabular"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.74rem',
              color: 'var(--text-muted)',
            }}
          >
            v1.0.0
          </span>
        </footer>
      </main>
    </div>
  );
}