import React, { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  alpha: number;
  size: number;
  life: number;
}

export const InteractiveBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', resize);
    resize();

    const handleClick = (e: MouseEvent) => {
      // Spawn a burst of tiny "XX" particles expanding outward
      const count = 20;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() * 0.5);
        const speed = 1 + Math.random() * 3;
        particlesRef.current.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.8,
          size: 4 + Math.random() * 4,
          life: 1.0,
        } as any);
      }
    };

    window.addEventListener('mousedown', handleClick);

    const update = () => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Deep techno gradient
      const gradient = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 0,
        canvas.width / 2, canvas.height / 2, canvas.width
      );
      gradient.addColorStop(0, '#020502');
      gradient.addColorStop(1, '#000000');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      particlesRef.current = particlesRef.current.filter(p => p.life > 0);

      particlesRef.current.forEach(p => {
        // Update position (expand outward)
        (p as any).x += (p as any).vx;
        (p as any).y += (p as any).vy;
        
        p.life -= 0.012;
        p.alpha = Math.pow(p.life, 2) * 0.6; // Smoother quadratic fade
        
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.globalAlpha = p.alpha;
        
        // Techno Glow
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#00FF41';
        ctx.fillStyle = '#00FF41';
        
        ctx.font = `${p.size}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('XX', 0, 0);
        
        // Add a tiny connecting line for "techno" feel
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(0, 255, 65, 0.1)';
        ctx.moveTo(0, 0);
        ctx.lineTo(-(p as any).vx * 5, -(p as any).vy * 5);
        ctx.stroke();
        
        ctx.restore();
      });

      requestAnimationFrame(update);
    };

    const animId = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousedown', handleClick);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
};
