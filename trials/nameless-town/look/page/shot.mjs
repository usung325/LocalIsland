// The scene camera: in the story's important scenes it comes in on whoever is talking, glides over to the next one, and goes back out at
// the end (Yoo Sung, 2026-12-24). A shot says what's in the middle and how many metres of the world are in the picture from top to bottom,
// and this turns it into where the camera is. No page is needed for this file.
export const FOV = (38 * Math.PI) / 180, PLAY = 0.55;   // PLAY: how far the camera looks down in play, in radians
const SOFT = 3.4;   // how quickly it follows: about 1.3 s for a whole move. More is quicker

// how it frames one person, or two. tall: metres from the top of the picture to the bottom. pitch: how far it looks down.
// aside: how far it stands to the side of where they're looking, 0 is straight into the face. up: what height of them is in the middle, as a part of how tall they are
export const FRAMES = {
  close: { tall: 1.75, pitch: 0.2, aside: 0.5, up: 0.66 },   // the one who's talking
  brim: { tall: 1.5, pitch: 0.2, aside: 0.85, up: 0.6 },     // Brim, when what it does counts. It never talks
  two: { tall: 2.4, pitch: 0.27, aside: 1.4, up: 0.5 },      // both from the side, while one chooses
  wide: { tall: 5.2, pitch: 0.4, aside: 0.95, up: 0.5 },     // the place, before it comes in
};

const DEG = Math.PI / 180, wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
// which way the camera has to stand to see somebody who looks towards `way` (radians, 0 is south). Always from the same side of the line
// between the two who talk, the one it came from, so that left and right never change places
export const from = (way, aside, base) => way + aside * (Math.sin(base - way) < 0 ? -1 : 1);

// a shot of somebody. who, other: { at, turn, tall (metres), lift }
export function shotOn(who, other, frame, base) {
  const f = typeof frame === 'string' ? FRAMES[frame] : frame, dx = other ? other.at[0] - who.at[0] : 0, dz = other ? other.at[2] - who.at[2] : 0, way = other && Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : who.turn * DEG;
  return { target: [who.at[0], who.at[1] + who.tall * f.up, who.at[2]], tall: f.tall, pitch: f.pitch, yaw: from(way, f.aside, base) };
}
// both of them, with the middle between them
export function shotOfTwo(a, b, frame, base) {
  const f = typeof frame === 'string' ? FRAMES[frame] : frame, way = Math.atan2(b.at[0] - a.at[0], b.at[2] - a.at[2]);
  return { target: [0, 1, 2].map((i) => (a.at[i] + b.at[i]) / 2 + (i === 1 ? (a.tall + b.tall) * 0.5 * f.up : 0)), tall: f.tall, pitch: f.pitch, yaw: from(way, f.aside, base) };
}

export const distOf = (tall) => tall / (2 * Math.tan(FOV / 2));   // from how far this much is in the picture

// the camera itself: it's pulled to where it should be and slows down before it gets there, whatever it did before
export function makeCamera({ target, dist, yaw, pitch = PLAY }) {
  const now = { target: [...target], dist, yaw, pitch }, speed = { target: [0, 0, 0], dist: 0, yaw: 0, pitch: 0 };
  const pull = (x, v, to, dt, k) => { const e = Math.exp(-k * dt), d = x - to, q = (v + k * d) * dt; return [to + (d + q) * e, (v - k * q) * e]; };   // a spring that never swings past
  return {
    now,
    cut(to) { Object.assign(now, { target: [...to.target], dist: to.dist, yaw: to.yaw, pitch: to.pitch }); Object.assign(speed, { target: [0, 0, 0], dist: 0, yaw: 0, pitch: 0 }); },
    go(to, dt, k = SOFT) {
      for (let i = 0; i < 3; i++) [now.target[i], speed.target[i]] = pull(now.target[i], speed.target[i], to.target[i], dt, k);
      const near = now.yaw + wrap(to.yaw - now.yaw); [now.yaw, speed.yaw] = pull(now.yaw, speed.yaw, near, dt, k);   // the short way round
      [now.pitch, speed.pitch] = pull(now.pitch, speed.pitch, to.pitch, dt, k);
      const [l, v] = pull(Math.log(now.dist), speed.dist, Math.log(to.dist), dt, k); now.dist = Math.exp(l); speed.dist = v;   // coming closer looks even this way
    },
    there: (to, near = 0.02) => Math.hypot(...to.target.map((v, i) => v - now.target[i])) < near * 4 && Math.abs(wrap(to.yaw - now.yaw)) < near && Math.abs(Math.log(to.dist / now.dist)) < near && Math.abs(to.pitch - now.pitch) < near,
  };
}
