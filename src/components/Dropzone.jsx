import React, { useRef, useState } from 'react';
import { Upload, FileUp } from 'lucide-react';

const SUPPORTED_CHIPS = ['PDF', 'DOCX', 'XLSX', 'CSV', 'JSON', 'PNG', 'JPG', 'WEBP', 'TXT', 'MD'];

export default function Dropzone({ onFileSelect, mode = 'convert' }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files) => {
    if (files && files.length > 0) {
      onFileSelect(files[0]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className="tactile-item"
      style={{
        width: '100%',
        padding: '44px 28px',
        borderRadius: 'var(--radius-card)',
        border: `1.5px dashed ${isDragging ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
        backgroundColor: isDragging ? 'var(--accent-primary-tint)' : 'var(--bg-surface)',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: '14px',
        outline: 'none',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Icon Badge */}
      <div
        style={{
          width: '54px',
          height: '54px',
          borderRadius: '14px',
          backgroundColor: isDragging ? 'var(--accent-primary)' : 'var(--accent-primary-tint)',
          color: isDragging ? '#FFFFFF' : 'var(--accent-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'background-color 0.2s ease, color 0.2s ease',
        }}
      >
        {isDragging ? <FileUp size={26} strokeWidth={2} /> : <Upload size={25} strokeWidth={2} />}
      </div>

      {/* Primary Prompt */}
      <div>
        <p
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.15rem',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '4px',
          }}
        >
          {isDragging
            ? 'Release to load into local workbench'
            : mode === 'compress'
              ? 'Drop any document or image to compress locally'
              : 'Drop any document or image to convert format'}
        </p>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Click to browse from your device, or press{' '}
          <kbd
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.76rem',
              padding: '2px 6px',
              borderRadius: '5px',
              backgroundColor: 'var(--bg-surface-muted)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            Ctrl + O
          </kbd>
        </p>
      </div>

      {/* Supported Format Chips */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '6px',
          marginTop: '6px',
          maxWidth: '520px',
        }}
      >
        {SUPPORTED_CHIPS.map((ext) => (
          <span
            key={ext}
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.7rem',
              fontWeight: 500,
              padding: '3px 8px',
              borderRadius: '6px',
              backgroundColor: 'var(--bg-surface-muted)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {ext}
          </span>
        ))}
      </div>
    </div>
  );
}