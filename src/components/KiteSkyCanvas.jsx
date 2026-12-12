import React, { useEffect, useRef, useState } from 'react';
import { Wind } from 'lucide-react';

const KITE_PALETTES = [
  ['#D95D39', '#FAF9F6'], // Terracotta & Warm Paper
  ['#2D3142', '#D95D39'], // Graphite & Terracotta
  ['#E07A5F', '#F4F1DE'], // Coral Clay & Cream
  ['#3D5A80', '#E0FBFC'], // Slate Blue & Sky Tint
  ['#E63946', '#F1FAEE'], // Crimson & Alabaster
  ['#F4A261', '#264653'], // Saffron Amber & Deep Teal
  ['#2A9D8F', '#FAF9F6'], // Jade & Warm White
  ['#B56576', '#EAAC8B'], // Muted Rose & Peach
];

export default function KiteSkyCanvas({ isCompressing = false }) {
  const canvasRef = useRef(null);
  const [windMode, setWindMode] = useState('calm'); // 'calm' | 'breezy' | 'still'
  const windRef = useRef(windMode);
  const compressingRef = useRef(isCompressing);

  useEffect(() => {
    windRef.current = windMode;
  }, [windMode]);

  useEffect(() => {
    compressingRef.current = isCompressing;
  }, [isCompressing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Drifting soft clouds
    const clouds = Array.from({ length: 7 }, (_, i) => ({
      x: (width / 6) * i + Math.random() * 120,
      y: 60 + Math.random() * (height * 0.55),
      scale: 0.75 + Math.random() * 0.85,
      speed: 0.12 + Math.random() * 0.16,
      opacity: 0.35 + Math.random() * 0.3,
    }));

    // ~66 Festival Kites across 3 depth layers
    const kites = Array.from({ length: 66 }, (_, i) => {
      const layer = i % 3; // 0 = far, 1 = mid, 2 = near
      const baseSize = layer === 0 ? 11 + Math.random() * 6 : layer === 1 ? 17 + Math.random() * 8 : 24 + Math.random() * 10;
      const palette = KITE_PALETTES[i % KITE_PALETTES.length];
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size: baseSize,
        layer,
        colorA: palette[0],
        colorB: palette[1],
        baseTilt: -0.35 + (Math.random() - 0.5) * 0.45,
        phase: Math.random() * Math.PI * 2,
        swaySpeed: 0.015 + Math.random() * 0.02,
        driftX: (0.15 + Math.random() * 0.25) * (layer + 1) * 0.45,
        driftY: -(0.08 + Math.random() * 0.18) * (layer + 1) * 0.4,
        tailWave: Math.random() * Math.PI * 2,
      };
    });

    const drawCloud = (c) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.fillStyle = `rgba(255, 255, 255, ${c.opacity})`;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.arc(32, -10, 46, 0, Math.PI * 2);
      ctx.arc(72, -4, 36, 0, Math.PI * 2);
      ctx.arc(102, 6, 28, 0, Math.PI * 2);
      ctx.arc(-32, 8, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawFestivalKite = (k, time, windFactor, boost) => {
      const sway = Math.sin(time * k.swaySpeed * 60 + k.phase) * (0.14 * windFactor + 0.03);
      const angle = k.baseTilt + sway;
      const s = k.size;
      const alpha = k.layer === 0 ? 0.52 : k.layer === 1 ? 0.78 : 0.94;

      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.globalAlpha = alpha;

      // Subtle cotton kite string trailing downward-left
      ctx.save();
      ctx.strokeStyle = 'rgba(45, 49, 66, 0.16)';
      ctx.lineWidth = k.layer === 2 ? 0.9 : 0.6;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.2);
      ctx.quadraticCurveTo(-s * 1.4, s * 2.2, -s * 2.8, s * 4.5);
      ctx.stroke();
      ctx.restore();

      ctx.rotate(angle);

      // Left half of diamond (patang)
      ctx.fillStyle = k.colorA;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(-s * 0.88, 0);
      ctx.lineTo(0, s);
      ctx.closePath();
      ctx.fill();

      // Right half of diamond
      ctx.fillStyle = k.colorB;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.88, 0);
      ctx.lineTo(0, s);
      ctx.closePath();
      ctx.fill();

      // Crisp border & central spine
      ctx.strokeStyle = 'rgba(34, 34, 34, 0.22)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.stroke();

      // Curved bamboo cross-spar (bow)
      ctx.beginPath();
      ctx.moveTo(-s * 0.88, 0);
      ctx.quadraticCurveTo(0, -s * 0.36, s * 0.88, 0);
      ctx.strokeStyle = 'rgba(45, 49, 66, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Triangular tail fin (tukkal)
      ctx.fillStyle = k.colorA;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.lineTo(-s * 0.26, s * 1.38);
      ctx.lineTo(s * 0.26, s * 1.38);
      ctx.closePath();
      ctx.fill();

      // Fluttering tail ribbons
      const flutter = Math.sin(time * (0.08 + boost * 0.12) * 60 + k.tailWave) * (s * 0.32 * windFactor);
      ctx.strokeStyle = k.colorB;
      ctx.lineWidth = k.layer === 2 ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(-s * 0.12, s * 1.38);
      ctx.quadraticCurveTo(flutter, s * 1.85, -flutter * 0.7, s * 2.3);
      ctx.stroke();

      ctx.restore();
    };

    let t = 0;
    const render = () => {
      t += 0.016;

      // Daytime open sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#BCE0F7');
      skyGrad.addColorStop(0.55, '#E3F2FC');
      skyGrad.addColorStop(1, '#FAF6EE');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft warm sun glow in top-left sky
      const sunGrad = ctx.createRadialGradient(width * 0.14, height * 0.14, 10, width * 0.14, height * 0.14, 340);
      sunGrad.addColorStop(0, 'rgba(255, 250, 235, 0.75)');
      sunGrad.addColorStop(1, 'rgba(255, 250, 235, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);

      const mode = windRef.current;
      const boost = compressingRef.current ? 1.8 : 0;
      const windMultiplier = mode === 'still' ? 0.12 : mode === 'breezy' ? 2.1 : 1.0;
      const effectiveWind = windMultiplier + boost;

      // Update & draw clouds
      clouds.forEach((c) => {
        c.x += c.speed * (mode === 'still' ? 0.2 : windMultiplier);
        if (c.x - 140 > width) c.x = -160;
        drawCloud(c);
      });

      // Update & draw kites back-to-front by layer
      for (let layer = 0; layer <= 2; layer++) {
        for (let i = 0; i < kites.length; i++) {
          const k = kites[i];
          if (k.layer !== layer) continue;

          k.x += k.driftX * effectiveWind;
          k.y += k.driftY * effectiveWind + Math.sin(t * 1.2 + k.phase) * 0.18 * effectiveWind;

          // Wrap smoothly around screen edges
          if (k.x - 60 > width) k.x = -60;
          if (k.x + 60 < 0) k.x = width + 60;
          if (k.y + 80 < 0) {
            k.y = height + 60;
            k.x = Math.random() * width;
          }
          if (k.y - 80 > height) k.y = -60;

          drawFestivalKite(k, t, effectiveWind, boost);
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 0,
          pointerEvents: 'none',
        }}
      />

      {/* Bottom-Right Sky Wind Controller Pill */}
      <div
        style={{
          position: 'fixed',
          right: '20px',
          bottom: '20px',
          zIndex: 30,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 8px 6px 12px',
          borderRadius: 'var(--radius-pill)',
          backgroundColor: 'var(--bg-glass)',
          border: '1px solid var(--border-subtle)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          boxShadow: '0 8px 24px -6px rgba(34, 34, 34, 0.12)',
          fontSize: '0.78rem',
          color: 'var(--text-secondary)',
        }}
      >
        <Wind size={14} style={{ color: 'var(--accent-primary)' }} />
        <span style={{ fontWeight: 500, marginRight: '4px' }}>Sky Wind</span>

        {['calm', 'breezy', 'still'].map((mode) => {
          const active = windMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setWindMode(mode)}
              className="tactile-item"
              style={{
                border: '1px solid',
                borderColor: active ? 'var(--accent-primary)' : 'transparent',
                backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                color: active ? '#FFFFFF' : 'var(--text-secondary)',
                borderRadius: 'var(--radius-pill)',
                padding: '3px 10px',
                fontSize: '0.74rem',
                fontWeight: 600,
                textTransform: 'capitalize',
                cursor: 'pointer',
                fontFamily: 'var(--font-body)',
              }}
            >
              {mode}
            </button>
          );
        })}
      </div>
    </>
  );
}