import React, { useEffect, useState } from 'react';
import {
  FileText,
  Minimize2,
  Download,
  RotateCcw,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import {
  compressFile,
  formatBytes,
  getFileExtension,
} from '../utils/fileProcessor.js';

export default function CompressPanel({ file, onReset, onCompressingChange }) {
  const [targetReduction, setTargetReduction] = useState(55); // 10% to 90%
  const [status, setStatus] = useState('idle'); // 'idle' | 'compressing' | 'done' | 'error'
  const [animatedBytes, setAnimatedBytes] = useState(file.size);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null); // { url, outputName, size }

  useEffect(() => {
    setStatus('idle');
    setAnimatedBytes(file.size);
    setErrorMsg('');
    if (result?.url) {
      URL.revokeObjectURL(result.url);
    }
    setResult(null);
    onCompressingChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
      onCompressingChange?.(false);
    };
  }, [result, onCompressingChange]);

  const estimatedSize = Math.max(
    1024,
    Math.round(file.size * (1 - targetReduction / 100))
  );

  const fidelityLabel =
    targetReduction <= 30
      ? 'High Fidelity • Minimal Loss'
      : targetReduction <= 65
        ? 'Balanced • Optimal Size & Clarity'
        : 'Maximum Squeeze • Compact Footprint';

  const handleCompress = async () => {
    setStatus('compressing');
    setErrorMsg('');
    onCompressingChange?.(true);

    if (result?.url) {
      URL.revokeObjectURL(result.url);
      setResult(null);
    }

    // Animate rolling byte counter during the hydraulic squeeze
    const startSize = file.size;
    const targetEst = estimatedSize;
    const duration = 900;
    const startTime = performance.now();

    const tickCounter = (now) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const current = Math.round(startSize - (startSize - targetEst) * eased);
      setAnimatedBytes(current);
      if (elapsed < 1) {
        requestAnimationFrame(tickCounter);
      }
    };
    requestAnimationFrame(tickCounter);

    try {
      const [{ blob, outputName }] = await Promise.all([
        compressFile(file, targetReduction),
        new Promise((r) => setTimeout(r, duration)),
      ]);

      const url = URL.createObjectURL(blob);
      setAnimatedBytes(blob.size);
      setResult({
        url,
        outputName,
        size: blob.size,
      });
      setStatus('done');
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to compress this file locally.');
      setStatus('error');
    } finally {
      onCompressingChange?.(false);
    }
  };

  const handleWipeMemory = () => {
    if (result?.url) {
      URL.revokeObjectURL(result.url);
    }
    setResult(null);
    setStatus('idle');
    onCompressingChange?.(false);
    onReset();
  };

  // Hydraulic plate offset calculation (0px at max squeeze, up to 36px open)
  const isSqueezing = status === 'compressing';
  const plateOffset = isSqueezing
    ? 4
    : status === 'done'
      ? 10
      : Math.round(38 - (targetReduction / 100) * 26);

  const actualSavingsPercent = result
    ? Math.max(0, Math.round(((file.size - result.size) / file.size) * 100))
    : targetReduction;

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
              Original: {formatBytes(file.size)} • {getFileExtension(file.name).toUpperCase() || 'FILE'}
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

      {/* Mechanical Hydraulic Press Visualization */}
      <div
        style={{
          position: 'relative',
          padding: '22px 20px',
          borderRadius: 'var(--radius-card)',
          backgroundColor: 'var(--bg-surface-muted)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '84px',
            position: 'relative',
          }}
        >
          {/* Left Hydraulic Press Platen */}
          <div
            style={{
              width: '16px',
              height: '62px',
              borderRadius: '4px',
              backgroundColor: 'var(--accent-secondary)',
              transform: `translateX(-${plateOffset}px)`,
              transition: isSqueezing
                ? 'transform 0.65s cubic-bezier(0.34, 1.56, 0.64, 1)'
                : 'transform 0.25s ease',
              boxShadow: '2px 0 8px rgba(45, 49, 66, 0.18)',
            }}
          />

          {/* Document Core Block Being Compressed */}
          <div
            style={{
              height: '52px',
              width: `${Math.max(76, 176 - targetReduction * 0.95)}px`,
              borderRadius: '8px',
              backgroundColor: isSqueezing
                ? 'var(--accent-primary)'
                : 'var(--bg-surface)',
              border: '1.5px solid var(--accent-primary)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'width 0.25s ease, background-color 0.25s ease',
              padding: '0 10px',
            }}
          >
            <span
              className="tabular"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: isSqueezing ? '#FFFFFF' : 'var(--text-primary)',
              }}
            >
              {isSqueezing
                ? formatBytes(animatedBytes)
                : status === 'done' && result
                  ? formatBytes(result.size)
                  : `~${formatBytes(estimatedSize)}`}
            </span>
            <span
              className="tabular"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.68rem',
                color: isSqueezing ? 'rgba(255,255,255,0.88)' : 'var(--accent-primary)',
                fontWeight: 600,
              }}
            >
              {status === 'done' && result
                ? `-${actualSavingsPercent}%`
                : `-${targetReduction}%`}
            </span>
          </div>

          {/* Right Hydraulic Press Platen */}
          <div
            style={{
              width: '16px',
              height: '62px',
              borderRadius: '4px',
              backgroundColor: 'var(--accent-secondary)',
              transform: `translateX(${plateOffset}px)`,
              transition: isSqueezing
                ? 'transform 0.65s cubic-bezier(0.34, 1.56, 0.64, 1)'
                : 'transform 0.25s ease',
              boxShadow: '-2px 0 8px rgba(45, 49, 66, 0.18)',
            }}
          />
        </div>

        <p
          style={{
            fontSize: '0.78rem',
            color: 'var(--text-secondary)',
            marginTop: '4px',
            fontWeight: 500,
          }}
        >
          {isSqueezing
            ? 'Applying local stream & raster compression...'
            : fidelityLabel}
        </p>
      </div>

      {/* Continuous 10% - 90% Compression Slider */}
      <div
        style={{
          padding: '16px 18px',
          borderRadius: 'var(--radius-card)',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
          }}
        >
          <label
            htmlFor="compression-slider"
            style={{
              fontSize: '0.84rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}
          >
            Compression Intensity
          </label>
          <span
            className="tabular"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '1.05rem',
              fontWeight: 700,
              color: 'var(--accent-primary)',
            }}
          >
            {targetReduction}%
          </span>
        </div>

        <input
          id="compression-slider"
          type="range"
          min="10"
          max="90"
          step="1"
          disabled={isSqueezing}
          value={targetReduction}
          onChange={(e) => {
            setTargetReduction(Number(e.target.value));
            if (status === 'done') setStatus('idle');
          }}
          style={{
            width: '100%',
            accentColor: 'var(--accent-primary)',
            cursor: isSqueezing ? 'not-allowed' : 'pointer',
          }}
        />

        <div
          className="tabular"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            color: 'var(--text-muted)',
          }}
        >
          <span>10% (Light)</span>
          <span>50% (Balanced)</span>
          <span>90% (Maximum)</span>
        </div>
      </div>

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
          disabled={isSqueezing}
          onClick={handleCompress}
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
            cursor: isSqueezing ? 'wait' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          <Minimize2 size={18} />
          {isSqueezing
            ? 'Compressing Locally...'
            : `Compress File (${targetReduction}% Target)`}
        </button>
      ) : (
        <div
          style={{
            padding: '16px',
            borderRadius: 'var(--radius-card)',
            backgroundColor: 'var(--status-success-bg)',
            border: '1px solid rgba(42, 123, 92, 0.28)',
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
                {result.outputName}
              </p>
              <p
                className="tabular"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.76rem',
                  color: 'var(--text-secondary)',
                }}
              >
                {formatBytes(file.size)} → {formatBytes(result.size)} (Saved {actualSavingsPercent}%)
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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
              Download Compressed
            </a>

            <button
              type="button"
              onClick={handleWipeMemory}
              title="Revoke Blob URL from Browser RAM"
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
      )}
    </div>
  );
}