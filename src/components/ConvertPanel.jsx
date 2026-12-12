import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  ArrowRight,
  Download,
  RotateCcw,
  CheckCircle2,
  Loader2,
  Trash2,
  FolderArchive,
} from 'lucide-react';
import {
  convertFile,
  formatBytes,
  getAvailableFormats,
  getFileExtension,
} from '../utils/fileProcessor.js';

function revokeResultUrls(res) {
  if (!res) return;
  if (res.url) URL.revokeObjectURL(res.url);
  if (Array.isArray(res.files)) {
    res.files.forEach((f) => {
      if (f.url) URL.revokeObjectURL(f.url);
    });
  }
}

export default function ConvertPanel({ file, onReset }) {
  const availableFormats = useMemo(() => getAvailableFormats(file), [file]);
  const [selectedFormat, setSelectedFormat] = useState(availableFormats[0] || null);
  const [imageQuality, setImageQuality] = useState(82);
  const [status, setStatus] = useState('idle'); // 'idle' | 'converting' | 'done' | 'error'
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null); // { url, outputName, size, files? }

  useEffect(() => {
    setSelectedFormat(availableFormats[0] || null);
    setStatus('idle');
    setErrorMsg('');
    revokeResultUrls(result);
    setResult(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file, availableFormats]);

  useEffect(() => {
    return () => revokeResultUrls(result);
  }, [result]);

  const handleConvert = async () => {
    if (!selectedFormat) return;
    setStatus('converting');
    setErrorMsg('');

    revokeResultUrls(result);
    setResult(null);

    try {
      await new Promise((r) => setTimeout(r, 240));
      const { blob, outputName, files } = await convertFile(file, selectedFormat, {
        quality: imageQuality / 100,
      });
      const url = URL.createObjectURL(blob);
      const mappedFiles = Array.isArray(files)
        ? files.map((f) => ({
            name: f.name,
            size: f.size,
            url: URL.createObjectURL(f.blob),
          }))
        : null;

      setResult({
        url,
        outputName,
        size: blob.size,
        files: mappedFiles,
      });
      setStatus('done');
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to parse this file locally.');
      setStatus('error');
    }
  };

  // Trigger separate downloads for each rendered page with a 180ms stagger so browsers allow all files
  const handleDownloadAllSeparately = () => {
    if (!result?.files) return;
    result.files.forEach((item, index) => {
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = item.url;
        a.download = item.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, index * 180);
    });
  };

  const handleWipeMemory = () => {
    revokeResultUrls(result);
    setResult(null);
    setStatus('idle');
    onReset();
  };

  const showQualitySlider =
    selectedFormat && (selectedFormat.ext === 'jpg' || selectedFormat.ext === 'webp');

  const isMultiFile = result?.files && result.files.length > 1;
  const totalSeparateBytes = isMultiFile
    ? result.files.reduce((acc, f) => acc + f.size, 0)
    : result?.size || 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Loaded File Header Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          padding: '14px 16px',
          borderRadius: 'var(--radius-card)',
          backgroundColor: 'var(--bg-surface-muted)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent-primary)',
              flexShrink: 0,
            }}
          >
            <FileText size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                fontWeight: 600,
                fontSize: '0.94rem',
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {file.name}
            </p>
            <p
              className="tabular"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.76rem',
                color: 'var(--text-secondary)',
              }}
            >
              {getFileExtension(file.name).toUpperCase() || 'FILE'} • {formatBytes(file.size)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleWipeMemory}
          className="tactile-item"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
            fontSize: '0.8rem',
            fontWeight: 500,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <RotateCcw size={14} />
          Change File
        </button>
      </div>

      {/* Format Matrix Selection */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '10px',
          }}
        >
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-secondary)',
            }}
          >
            Select Target Format
          </span>
          {selectedFormat && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.76rem',
                color: 'var(--accent-primary)',
                fontWeight: 600,
              }}
            >
              → .{selectedFormat.ext.toUpperCase()}
            </span>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
            gap: '10px',
          }}
        >
          {availableFormats.map((fmt) => {
            const isSelected = selectedFormat?.id === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => {
                  setSelectedFormat(fmt);
                  if (status === 'done') setStatus('idle');
                }}
                className="tactile-item"
                style={{
                  textAlign: 'left',
                  padding: '13px 14px',
                  borderRadius: 'var(--radius-card)',
                  border: `1.5px solid ${
                    isSelected ? 'var(--accent-primary)' : 'var(--border-subtle)'
                  }`,
                  backgroundColor: isSelected
                    ? 'var(--accent-primary-tint)'
                    : 'var(--bg-surface)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      padding: '2px 7px',
                      borderRadius: '5px',
                      backgroundColor: isSelected
                        ? 'var(--accent-primary)'
                        : 'var(--bg-surface-muted)',
                      color: isSelected ? '#FFFFFF' : 'var(--text-primary)',
                    }}
                  >
                    .{fmt.ext.toUpperCase()}
                  </span>
                </div>
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    color: 'var(--text-primary)',
                    marginTop: '4px',
                  }}
                >
                  {fmt.label}
                </span>
                <span
                  style={{
                    fontSize: '0.76rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.35,
                  }}
                >
                  {fmt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Raster Quality Control */}
      {showQualitySlider && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 'var(--radius-card)',
            backgroundColor: 'var(--bg-surface-muted)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <label
            htmlFor="convert-quality"
            style={{
              fontSize: '0.84rem',
              fontWeight: 500,
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
            }}
          >
            Output Encoding Quality
          </label>
          <input
            id="convert-quality"
            type="range"
            min="40"
            max="100"
            value={imageQuality}
            onChange={(e) => setImageQuality(Number(e.target.value))}
            style={{ flex: 1, accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
          />
          <span
            className="tabular"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--accent-primary)',
              minWidth: '40px',
              textAlign: 'right',
            }}
          >
            {imageQuality}%
          </span>
        </div>
      )}

      {/* Error Message */}
      {status === 'error' && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: 'rgba(217, 93, 57, 0.1)',
            border: '1px solid var(--accent-primary)',
            color: 'var(--accent-primary-hover)',
            fontSize: '0.84rem',
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Action / Download Footer */}
      {status !== 'done' || !result ? (
        <button
          type="button"
          disabled={status === 'converting' || !selectedFormat}
          onClick={handleConvert}
          className="tactile-cta"
          style={{
            width: '100%',
            padding: '14px 20px',
            borderRadius: 'var(--radius-card)',
            border: 'none',
            backgroundColor: 'var(--accent-primary)',
            color: '#FFFFFF',
            fontFamily: 'var(--font-display)',
            fontSize: '1rem',
            fontWeight: 600,
            cursor: status === 'converting' ? 'wait' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          {status === 'converting' ? (
            <>
              <Loader2 size={18} className="spin" />
              Converting in Browser RAM...
            </>
          ) : (
            <>
              Convert to {selectedFormat?.ext.toUpperCase()}
              <ArrowRight size={18} />
            </>
          )}
        </button>
      ) : (
        <div
          style={{
            padding: '16px',
            borderRadius: 'var(--radius-card)',
            backgroundColor: 'var(--status-success-bg)',
            border: '1px solid rgba(42, 123, 92, 0.28)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CheckCircle2 size={20} style={{ color: 'var(--status-success)', flexShrink: 0 }} />
              <div>
                <p style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                  {isMultiFile
                    ? `${result.files.length} Pages Converted (${selectedFormat.ext.toUpperCase()})`
                    : result.outputName}
                </p>
                <p
                  className="tabular"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.76rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Ready • {formatBytes(totalSeparateBytes)} total generated locally
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              {isMultiFile ? (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadAllSeparately}
                    className="tactile-cta"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '10px 16px',
                      borderRadius: '10px',
                      border: 'none',
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                      fontWeight: 600,
                      fontSize: '0.86rem',
                      cursor: 'pointer',
                    }}
                  >
                    <Download size={16} />
                    Download All ({result.files.length} Files)
                  </button>

                  <a
                    href={result.url}
                    download={result.outputName}
                    className="tactile-item"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      textDecoration: 'none',
                      fontWeight: 600,
                      fontSize: '0.84rem',
                    }}
                  >
                    <FolderArchive size={15} />
                    ZIP ({formatBytes(result.size)})
                  </a>
                </>
              ) : (
                <a
                  href={result.url}
                  download={result.outputName}
                  className="tactile-cta"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    padding: '10px 18px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--accent-primary)',
                    color: '#FFFFFF',
                    textDecoration: 'none',
                    fontWeight: 600,
                    fontSize: '0.88rem',
                  }}
                >
                  <Download size={16} />
                  Download File
                </a>
              )}

              <button
                type="button"
                onClick={handleWipeMemory}
                title="Revoke Blob URLs from Browser RAM"
                className="tactile-item"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={15} />
                Wipe RAM
              </button>
            </div>
          </div>

          {/* Individual Page Download Chips for Multi-Page PDFs */}
          {isMultiFile && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                paddingTop: '10px',
                borderTop: '1px solid rgba(42, 123, 92, 0.18)',
              }}
            >
              {result.files.map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  download={item.name}
                  className="tactile-item"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 10px',
                    borderRadius: '7px',
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-primary)',
                    textDecoration: 'none',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.74rem',
                  }}
                >
                  <Download size={12} style={{ color: 'var(--accent-primary)' }} />
                  {item.name} ({formatBytes(item.size)})
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}