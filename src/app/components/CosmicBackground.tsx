import { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  opacityDelta: number;
  driftX: number;
  driftY: number;
}

interface ShootingStar {
  x: number;
  y: number;
  angle: number;
  speed: number;
  length: number;
  opacity: number;
  active: boolean;
  timer: number;
}

interface NebulaBlob {
  x: number;
  y: number;
  radius: number;
  color: string;
  opacity: number;
  pulseDelta: number;
}

export function CosmicBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId: number;
    let stars: Star[] = [];
    let shootingStars: ShootingStar[] = [];
    let nebulae: NebulaBlob[] = [];

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      init();
    };

    const init = () => {
      const w = canvas.width;
      const h = canvas.height;
      const count = Math.min(200, Math.floor((w * h) / 1800));

      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        size: Math.random() * 1.6 + 0.2,
        opacity: Math.random() * 0.7 + 0.2,
        opacityDelta: (Math.random() - 0.5) * 0.006,
        driftX: (Math.random() - 0.5) * 0.04,
        driftY: (Math.random() - 0.5) * 0.04,
      }));

      shootingStars = Array.from({ length: 4 }, () => makeShooting(w, h));

      nebulae = [
        { x: w * 0.15, y: h * 0.2, radius: w * 0.55, color: "107,33,168", opacity: 0.18, pulseDelta: 0.0004 },
        { x: w * 0.85, y: h * 0.65, radius: w * 0.4, color: "0,180,255", opacity: 0.12, pulseDelta: -0.0003 },
        { x: w * 0.5, y: h * 0.85, radius: w * 0.35, color: "180,60,220", opacity: 0.1, pulseDelta: 0.0005 },
        { x: w * 0.7, y: h * 0.15, radius: w * 0.28, color: "212,160,23", opacity: 0.08, pulseDelta: -0.0002 },
      ];
    };

    const makeShooting = (w: number, h: number): ShootingStar => ({
      x: Math.random() * w * 0.8,
      y: Math.random() * h * 0.4,
      angle: Math.PI / 5 + (Math.random() - 0.5) * 0.3,
      speed: Math.random() * 5 + 3,
      length: Math.random() * 90 + 50,
      opacity: 0,
      active: false,
      timer: Math.random() * 300,
    });

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Nebulae
      nebulae.forEach(n => {
        n.opacity += n.pulseDelta;
        if (n.opacity > 0.22 || n.opacity < 0.05) n.pulseDelta *= -1;
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.radius);
        g.addColorStop(0, `rgba(${n.color}, ${n.opacity})`);
        g.addColorStop(0.5, `rgba(${n.color}, ${n.opacity * 0.4})`);
        g.addColorStop(1, `rgba(${n.color}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      // Stars
      stars.forEach(s => {
        s.opacity += s.opacityDelta;
        if (s.opacity > 0.95 || s.opacity < 0.08) s.opacityDelta *= -1;
        s.x += s.driftX;
        s.y += s.driftY;
        if (s.x < 0) s.x = w;
        if (s.x > w) s.x = 0;
        if (s.y < 0) s.y = h;
        if (s.y > h) s.y = 0;

        const glowR = s.size * 4;
        const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, glowR);
        glow.addColorStop(0, `rgba(200, 220, 255, ${s.opacity * 0.6})`);
        glow.addColorStop(1, "rgba(100,140,255,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255,255,255,${s.opacity})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Shooting stars
      shootingStars.forEach((ss, i) => {
        ss.timer--;
        if (!ss.active) {
          if (ss.timer <= 0) {
            shootingStars[i] = { ...makeShooting(w, h), active: true, timer: 0, opacity: 0 };
          }
          return;
        }
        ss.opacity = Math.min(1, ss.opacity + 0.07);
        ss.x += Math.cos(ss.angle) * ss.speed;
        ss.y += Math.sin(ss.angle) * ss.speed;

        const tx = ss.x - Math.cos(ss.angle) * ss.length;
        const ty = ss.y - Math.sin(ss.angle) * ss.length;
        const g = ctx.createLinearGradient(tx, ty, ss.x, ss.y);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.7, `rgba(200,220,255,${ss.opacity * 0.5})`);
        g.addColorStop(1, `rgba(255,255,255,${ss.opacity})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(ss.x, ss.y);
        ctx.stroke();

        if (ss.x > w + 150 || ss.y > h + 150) {
          shootingStars[i] = { ...makeShooting(w, h), active: false, timer: Math.random() * 200 + 100 };
        }
      });

      rafId = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ pointerEvents: "none" }}
    />
  );
}
