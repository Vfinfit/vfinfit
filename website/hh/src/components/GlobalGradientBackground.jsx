import React, { useRef, useEffect } from 'react';

export default function GlobalGradientBackground() {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth * window.devicePixelRatio;
      canvas.height = window.innerHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      time += 0.003;

      ctx.clearRect(0, 0, w, h);

      // Base atmospheric mesh gradient
      const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
      baseGrad.addColorStop(0, '#eaf2fe');
      baseGrad.addColorStop(0.3, '#f1f6ff');
      baseGrad.addColorStop(0.7, '#f7faff');
      baseGrad.addColorStop(1, '#eef5fe');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      // Multi-layered soft undulating waves (matching the hero visual style)
      const waveLayers = [
        { yRatio: 0.15, amp: 45, freq: 0.0012, speed: 0.7, color: 'rgba(59, 130, 246, 0.09)' },
        { yRatio: 0.35, amp: 60, freq: 0.0016, speed: 0.5, color: 'rgba(96, 165, 250, 0.11)' },
        { yRatio: 0.55, amp: 50, freq: 0.0014, speed: 0.9, color: 'rgba(147, 197, 253, 0.12)' },
        { yRatio: 0.75, amp: 70, freq: 0.0011, speed: 0.6, color: 'rgba(59, 130, 246, 0.08)' },
        { yRatio: 0.90, amp: 55, freq: 0.0015, speed: 0.8, color: 'rgba(191, 219, 254, 0.14)' },
      ];

      waveLayers.forEach((layer, idx) => {
        const baseOffset = h * layer.yRatio;
        const currentSpeed = time * layer.speed + idx * 1.5;

        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, baseOffset);

        const step = Math.max(15, Math.floor(w / 60));
        for (let x = 0; x <= w + step; x += step) {
          const wave1 = Math.sin(x * layer.freq + currentSpeed) * layer.amp;
          const wave2 = Math.cos(x * layer.freq * 1.8 + currentSpeed * 0.7) * (layer.amp * 0.4);
          const y = baseOffset + wave1 + wave2;
          ctx.lineTo(x, y);
        }

        ctx.lineTo(w, h);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, baseOffset - layer.amp, 0, h);
        grad.addColorStop(0, layer.color);
        grad.addColorStop(0.6, 'rgba(238, 246, 255, 0.4)');
        grad.addColorStop(1, 'rgba(248, 250, 252, 0.85)');
        ctx.fillStyle = grad;
        ctx.fill();
      });

      // Ambient radial soft glow spheres for depth
      const radial1 = ctx.createRadialGradient(w * 0.15, h * 0.2, 10, w * 0.15, h * 0.2, w * 0.4);
      radial1.addColorStop(0, 'rgba(59, 130, 246, 0.08)');
      radial1.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = radial1;
      ctx.fillRect(0, 0, w, h);

      const radial2 = ctx.createRadialGradient(w * 0.85, h * 0.6, 10, w * 0.85, h * 0.6, w * 0.45);
      radial2.addColorStop(0, 'rgba(96, 165, 250, 0.07)');
      radial2.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = radial2;
      ctx.fillRect(0, 0, w, h);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block opacity-95"
      />
      {/* Subtle overlay texture grid */}
      <div 
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#1d54f7 1px, transparent 1px)`,
          backgroundSize: '32px 32px'
        }}
      />
    </div>
  );
}
