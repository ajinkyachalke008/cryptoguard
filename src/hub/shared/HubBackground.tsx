// src/hub/shared/HubBackground.tsx
'use client';

import React, { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  vx: number;
  vy: number;
}

const HubBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const stars: Star[] = Array.from({ length: 120 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.4,
      alpha: 0.15 + Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
    }));

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        s.x = (s.x + s.vx + width) % width;
        s.y = (s.y + s.vy + height) % height;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 215, 0, ${s.alpha})`;
        ctx.fill();
      }
      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[-1] pointer-events-none overflow-hidden bg-[#050505]">
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% 15%, rgba(255, 204, 0, 0.08), transparent 70%), radial-gradient(ellipse 50% 40% at 80% 85%, rgba(255, 180, 0, 0.04), transparent 70%)',
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-55" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/80" />
    </div>
  );
};

export default HubBackground;
