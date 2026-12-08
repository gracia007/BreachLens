/**
 * Animated pixel starfield behind every page.
 *
 * One full-screen <canvas> fixed behind the content. Every frame we:
 *   1. move each star a little to the left (3 layers: far stars move slowly,
 *      near stars move faster -> a "parallax" feeling of depth),
 *   2. make the bright stars twinkle,
 *   3. now and then, send a shooting star across the sky.
 *
 * Stars are drawn as square blocks snapped to a 3px grid, so they stay pixel art.
 * If the user has "reduce motion" turned on in their OS, we draw one still frame.
 */
import { useEffect, useRef } from "react";

const GRID = 3; // one "pixel" of the sky = 3 screen pixels
const LAYERS = [
  { speed: 3, size: 1, color: "#2b4a9c", share: 0.55 },  // far away, slow, dim
  { speed: 8, size: 1, color: "#5f8fe0", share: 0.32 },  // middle
  { speed: 16, size: 2, color: "#a8d8ff", share: 0.13 }, // close, fast, bright
];

const snap = (v) => Math.round(v / GRID) * GRID;

function makeStars(width, height) {
  const total = Math.round((width * height) / 7000);
  const stars = [];
  LAYERS.forEach((layer, li) => {
    for (let i = 0; i < total * layer.share; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        layer: li,
        phase: Math.random() * Math.PI * 2, // so they don't all twinkle together
        rate: 1 + Math.random() * 2,
      });
    }
  });
  return stars;
}

export default function Starfield() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let stars = [];
    let shooting = null; // { x, y, life }
    let nextShot = 3; // seconds until the next shooting star
    let last = performance.now();
    let frame;

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      stars = makeStars(width, height);
    };

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height);
      const t = time / 1000;

      for (const s of stars) {
        const layer = LAYERS[s.layer];
        const size = layer.size * GRID;
        // Bright stars blink on/off in hard steps (no smooth fading = more 8-bit)
        const twinkle = Math.sin(t * s.rate + s.phase);
        if (s.layer === 2 && twinkle < -0.6) continue;
        ctx.globalAlpha = twinkle > 0.85 ? 1 : 0.75;
        ctx.fillStyle = layer.color;
        const x = snap(s.x);
        const y = snap(s.y);
        ctx.fillRect(x, y, size, size);
        // At their brightest, near stars get a little "+" sparkle
        if (s.layer === 2 && twinkle > 0.85) {
          ctx.globalAlpha = 0.45;
          ctx.fillRect(x - GRID, y + GRID / 2, size + GRID * 2, GRID);
          ctx.fillRect(x + GRID / 2, y - GRID, GRID, size + GRID * 2);
        }
      }

      // Shooting star: a bright head with a fading tail of squares
      if (shooting) {
        for (let i = 0; i < 8; i++) {
          ctx.globalAlpha = (1 - i / 8) * Math.min(1, shooting.life);
          ctx.fillStyle = i === 0 ? "#ffffff" : "#a8d8ff";
          ctx.fillRect(snap(shooting.x + i * 9), snap(shooting.y - i * 4.5), GRID * 2, GRID * 2);
        }
      }
      ctx.globalAlpha = 1;
    };

    const step = (time) => {
      const dt = Math.min(0.05, (time - last) / 1000); // seconds since last frame
      last = time;

      for (const s of stars) {
        s.x -= LAYERS[s.layer].speed * dt;
        if (s.x < -GRID * 2) {
          s.x = width + GRID; // wrap around to the right edge
          s.y = Math.random() * height;
        }
      }

      nextShot -= dt;
      if (!shooting && nextShot <= 0) {
        shooting = { x: width * (0.3 + Math.random() * 0.7), y: Math.random() * height * 0.4, life: 1.2 };
        nextShot = 4 + Math.random() * 6;
      }
      if (shooting) {
        shooting.x -= 420 * dt;
        shooting.y += 210 * dt;
        shooting.life -= dt;
        if (shooting.life <= 0) shooting = null;
      }

      draw(time);
      frame = requestAnimationFrame(step);
    };

    resize();
    window.addEventListener("resize", resize);
    if (reduceMotion) draw(0);
    else frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
