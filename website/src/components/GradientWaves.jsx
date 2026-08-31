import React, { useRef, useEffect } from 'react';

export default function GradientWaves({
  horizonColor = '#3b82f6',
  waveColor = '#60a5fa',
  crestColor = '#ffffff',
  speed = 0.4,
  amplitude = 2.5,
  waveScale = 0.6,
  waveRatio = 0.9,
  swell = 35,
  turbulence = 20,
  tilt = 1.11,
  zoom = 1.0,
  height = 5.5,
  fogDepth = 15,
  detail = 'medium',
  brightness = 1.0,
  opacity = 1.0,
  mouseInteraction = true,
  parallaxStrength = 0.5,
  grain = true,
  grainIntensity = 0.03,
  className = '',
}) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5 });
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let time = 0;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener('resize', resize);

    const handleMouse = (e) => {
      if (!mouseInteraction) return;
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
    };
    canvas.addEventListener('mousemove', handleMouse);

    // Parse hex color to RGB
    const hex2rgb = (hex) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return { r, g, b };
    };

    const hc = hex2rgb(horizonColor);
    const wc = hex2rgb(waveColor);
    const cc = hex2rgb(crestColor);

    const draw = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      time += speed * 0.01;

      // Clear
      ctx.clearRect(0, 0, w, h);

      // Background gradient (light horizon)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, `rgba(${hc.r}, ${hc.g}, ${hc.b}, ${opacity * 0.15})`);
      bgGrad.addColorStop(0.5, `rgba(224, 237, 255, ${opacity * 0.4})`);
      bgGrad.addColorStop(1, `rgba(248, 250, 252, ${opacity})`);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Mouse offset
      const mx = (mouseRef.current.x - 0.5) * parallaxStrength * 40;
      const my = (mouseRef.current.y - 0.5) * parallaxStrength * 20;

      // Draw wave layers
      const numWaves = detail === 'high' ? 8 : detail === 'medium' ? 6 : 4;
      for (let layer = 0; layer < numWaves; layer++) {
        const layerRatio = layer / numWaves;
        const layerY = h * (0.35 + layerRatio * 0.55);
        const layerAmp = amplitude * (15 + swell * (1 - layerRatio) * 0.3) * waveScale;
        const layerSpeed = time * (1 + layerRatio * 0.5) + layer * 0.8;
        const layerAlpha = (0.2 + layerRatio * 0.25) * opacity * brightness;

        // Interpolate color
        const r = Math.round(wc.r + (cc.r - wc.r) * layerRatio * 0.4);
        const g = Math.round(wc.g + (cc.g - wc.g) * layerRatio * 0.4);
        const b = Math.round(wc.b + (cc.b - wc.b) * layerRatio * 0.4);

        ctx.beginPath();
        ctx.moveTo(-10, h + 10);

        const segments = Math.max(40, Math.round(w / 8));
        for (let i = 0; i <= segments; i++) {
          const x = (i / segments) * (w + 20) - 10;
          const xNorm = x / w;

          const wave1 = Math.sin(xNorm * Math.PI * 2 * waveRatio + layerSpeed) * layerAmp;
          const wave2 = Math.sin(xNorm * Math.PI * 3.7 + layerSpeed * 1.3 + layer) * layerAmp * 0.4;
          const turb = Math.sin(xNorm * Math.PI * 7 + time * 2 + layer * 2.5) * turbulence * 0.15 * waveScale;

          const mouseWave = mouseInteraction
            ? Math.sin((xNorm - mouseRef.current.x) * Math.PI * 4) * mx * 0.3 * (1 - layerRatio)
            : 0;

          const y = layerY + wave1 + wave2 + turb + mouseWave + my * (1 - layerRatio);
          ctx.lineTo(x, y);
        }

        ctx.lineTo(w + 10, h + 10);
        ctx.closePath();

        const waveGrad = ctx.createLinearGradient(0, layerY - layerAmp, 0, h);
        waveGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${layerAlpha * 0.8})`);
        waveGrad.addColorStop(0.3, `rgba(${r}, ${g}, ${b}, ${layerAlpha * 0.4})`);
        waveGrad.addColorStop(1, `rgba(248, 250, 252, ${layerAlpha * 0.9})`);

        ctx.fillStyle = waveGrad;
        ctx.fill();

        // Crest highlight on front waves
        if (layerRatio > 0.5) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${layerAlpha * 0.8})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // Fog at bottom blending seamlessly with page background #f8fafc
      if (fogDepth > 0) {
        const fogGrad = ctx.createLinearGradient(0, h - fogDepth * 8, 0, h);
        fogGrad.addColorStop(0, 'rgba(248, 250, 252, 0)');
        fogGrad.addColorStop(1, 'rgba(248, 250, 252, 0.95)');
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, h - fogDepth * 8, w, fogDepth * 8);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('mousemove', handleMouse);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [horizonColor, waveColor, crestColor, speed, amplitude, waveScale, waveRatio, swell, turbulence, tilt, zoom, height, fogDepth, detail, brightness, opacity, mouseInteraction, parallaxStrength, grain, grainIntensity]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full ${className}`}
      style={{ opacity }}
    />
  );
}
