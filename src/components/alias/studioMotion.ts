// Portfolio preview of the Liquid Studio flower transition and Ink Lab presets.
export const studies = [
  {
    name: "Dissolve",
    controls: [["Progress", 0, 100, "%"], ["Stagger", 0, 100, "%"], ["Flow", 0, 100, "%"], ["Stretch", 0, 100, "%"]],
    presets: [["Flower", [32, 68, 45, 18]], ["Scatter", [55, 90, 92, 8]], ["Stream", [47, 84, 66, 89]]],
  },
  {
    name: "Body & Ink",
    controls: [["Breathing", 6, 30, " / min"], ["Heartbeat", 50, 150, " bpm"], ["Eye and brow activity", 0, 100, "%"], ["Gaze offset", -100, 100, ""]],
    presets: [["Calm", [9, 60, 8, 0]], ["Tension", [25, 120, 65, -8]], ["Anger", [28, 138, 96, 0]]],
  },
] as const;

const tau = 2 * Math.PI;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

// Stable particle locations let scrubbing retrace the same motion in both directions.
function seed(i: number) {
  const n = Math.sin(i * 125.53) * 42377.91;
  return n - Math.floor(n);
}
function makeFlower() {
  const dots: {x:number, y:number, angle:number, scatter:number, lag:number}[] = [];
  for (let y = -160; y <= 160; y += 6) {
    for (let x = -160; x <= 160; x += 6) {
      const angle = Math.atan2(y, x);
      const distance = Math.hypot(x, y);
      const edge = 104 + 46 * Math.cos(6 * angle + 0.6);
      if (distance > edge) continue;
      const i = dots.length + 1;
      dots.push({x, y, angle, scatter: seed(i), lag: .55 * seed(i + 7000) + .45 * (1 - distance / edge)});
    }
  }
  return dots;
}
const petals = makeFlower();

export function paintFlower(ctx: CanvasRenderingContext2D, values: number[], t: number) {
  const [, stagger, flow, stretch] = values.map(v => v / 100);
  ctx.fillStyle = "#56398a";
  for (const dot of petals) {
    const u = clamp((t - .82 * stagger * dot.lag) / (1 - .82 * stagger));
    if (u >= 1) continue;
    const a = dot.angle + flow * (dot.scatter - .5) * 4 + u * .7;
    const travel = (18 + 125 * flow) * u * (.28 + dot.scatter);
    const x = dot.x + Math.cos(a) * travel + stretch * u * 108;
    const y = dot.y + Math.sin(a) * travel - stretch * u * 62;
    const r = 4.8 * (1 - u ** 1.65);
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1 + stretch * u * 3), r, -.52, 0, tau);
    ctx.fill();
  }
}

export type InkMotion = {time:number, breath:number, pulse:number, air:number, x:number, y:number};

// Use the same ranges and eye-activity threshold as the English Ink Lab.
export function paintInk(ctx: CanvasRenderingContext2D, motion: InkMotion, values: number[],
  dt: number, pointer: number[], inhale: boolean) {
  const [breathing, heartbeat, brows, gaze] = values;
  motion.time += dt;
  motion.breath += tau * dt * breathing / 60;
  motion.pulse += tau * dt * heartbeat / 60;
  const ease = 1 - Math.exp(-dt * 7);
  motion.air += ((inhale ? 1.4 : Math.sin(motion.breath)) - motion.air) * ease;
  motion.x += (pointer[0] * 75 - motion.x) * ease;
  motion.y += (pointer[1] * 60 - motion.y) * ease;
  const sharp = clamp((brows / 100 - .67) * 3.45);
  const strain = brows / 100 * (1 - sharp);
  const radius = 113 + 9 * motion.air - 7 * strain;
  ctx.translate(gaze * .86 + motion.x, motion.y);
  const aspect = 1 + .025 * motion.air - .09 * strain;
  ctx.scale(aspect, 1 / aspect);
  ctx.beginPath();
  for (let i = 0; i < 540; i++) {
    const v = i * tau / 540;
    const ridge = Math.max(0, Math.cos(11 * (v + .024 * Math.sin(3*v)) + .25 * Math.sin(motion.time * 4)));
    const r = radius * (1 + .008 * Math.sin(3*v + motion.time) +
      strain * .08 * Math.sin(10*v + motion.time) + sharp * (.23 * ridge ** 3 - .04));
    ctx.lineTo(r * Math.cos(v), r * Math.sin(v));
  }
  ctx.closePath();
  const x = 43 * Math.cos(motion.pulse), y = 38 * Math.sin(motion.pulse);
  const color = ctx.createRadialGradient(x,y,0,x,y,96);
  color.addColorStop(0,"#303036");
  color.addColorStop(1,"#09090a");
  ctx.fillStyle = color;
  ctx.fill();
}
