// The marker stroke behind a heading, the same as behind an open tab in the apps (Controls/MarkerStroke.cs in KillerUI).
// A heading's own words pick its stroke, so it is the same on every visit.

/** 0 and 1: length of the left and right end. 2 and 3: how many strands each has. 4 and 5: the shape of each end. 6: tilt. 7 and 8: thin streaks above and below. */
type Look = number[];

/** How far the stroke reaches past the words. */
export function headingRoom(fontSize: number) {
  return { left: 7 * fontSize / 13, right: 8 * fontSize / 13, edge: 3 };
}

export function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/** Numbers from 0 to 1 that are the same for the same start. */
export function random(start: number) {
  let q = start | 0;
  return () => {
    q = q + 0x6D2B79F5 | 0;
    let t = Math.imul(q ^ q >>> 15, 1 | q);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function look(key: string): Look {
  const r = random(hash(key));
  const rough = r() < 0.35;
  const left = rough ? 1 + 0.2 * r() : 0.6 + 0.4 * r();
  const right = rough ? 0.55 + 0.15 * r() : 0.8 + 0.35 * r();
  return [left, right, 0.7 + 0.3 * r(), 0.7 + 0.3 * r(), Math.floor(r() * 6), Math.floor(r() * 6), (r() < 0.5 ? -1 : 1) * (0.25 + 0.75 * r()), Math.floor(r() * 4), Math.floor(r() * 4)];
}

function alike(a: Look, b: Look) {
  const d = Math.abs(a[0] - b[0]) * 1.6 + Math.abs(a[1] - b[1]) * 1.6 + Math.abs(a[2] - b[2]) + Math.abs(a[3] - b[3]) + Math.abs(a[6] - b[6]) * 0.5;
  return d + (a[4] !== b[4] ? 0.35 : 0) + (a[5] !== b[5] ? 0.5 : 0) + (a[7] !== b[7] ? 0.15 : 0) + (a[8] !== b[8] ? 0.15 : 0) < 1;
}

/** The key of a stroke for these words. One too much like those before it (the last seven) is passed over for the next. */
export function pickStroke(words: string, near: Look[]) {
  let key = words;
  for (let n = 1; n < 40; n++) {
    const mine = look(key);
    if (!near.some(other => alike(mine, other)) && !near.slice(-3).some(other => other[5] === mine[5])) {
      break;
    }
    key = `${words}#${n}`;
  }
  return key;
}

/** The outline as an SVG path. Width and height include the room around the words. `move` can put each point somewhere else. */
export function strokePath(w: number, h: number, key: string, room = { left: 7, right: 8 }, dx = 0, dy = 0, strands = 9, move = (x: number, y: number) => [x, y]) {
  const v = look(key);
  const r = random(hash(`ends ${key}`));
  const between = (a: number, b: number) => a + (b - a) * r();
  const streaks = h >= 18;
  const top = streaks ? Math.max(1.6, h * 0.095) : 0.6;
  const tilt = v[6] * Math.min(h * 0.1, w * 0.02);
  let path = '';
  const add = (...p: number[]) => {
    for (let i = 0; i < p.length; i += 2) {
      const y = Math.min(h, Math.max(0, p[i + 1] + tilt * (0.5 - p[i] / w)));
      const [atX, atY] = move(p[i], y);
      path += `${i ? 'L' : 'M'}${(atX + dx).toFixed(1)} ${(atY + dy).toFixed(1)}`;
    }
    path += 'Z';
  };

  // The body, solid behind the words
  const x0 = room.left;
  const x1 = w - room.right;
  const n = Math.max(3, Math.floor((x1 - x0) / 18));
  const body: number[] = [];
  for (let i = 0; i <= n; i++) {
    body.push(x0 + (x1 - x0) * i / n, top + (i === 0 || i === n ? 0 : between(-0.6, 0.4)));
  }
  for (let i = n; i >= 0; i--) {
    body.push(x0 + (x1 - x0) * i / n, h - top + (i === 0 || i === n ? 0 : between(-0.4, 0.6)));
  }
  add(...body);

  // The frayed ends
  const most = Math.min(strands, Math.max(5, Math.round((h - 2 * top) / 2.1)));
  for (const end of [0, 1]) {
    const m = Math.max(4, Math.round(most * v[2 + end]));
    const shape = v[4 + end];
    const step = (h - 2 * top) / m;
    const root = end ? x1 : x0;
    const sign = end ? 1 : -1;
    const longest = (end ? room.right : room.left) / (shape === 5 ? 1.2 : 1.05);
    const odd = r() < 0.5 ? 0 : 1;
    const lone = Math.floor(r() * m);
    for (let i = 0; i < m; i++) {
      const t = i / (m - 1);
      const c = Math.abs(2 * t - 1);
      let e = [() => between(0.2, 1), () => 1.05 - 0.65 * t, () => 0.4 + 0.65 * t, () => 1.05 - 0.6 * c, () => 0.45 + 0.6 * c, () => i === lone ? 1.2 : between(0.25, 0.6)][shape]();
      if (shape > 0 && shape < 5) {
        e *= i % 2 === odd ? between(0.4, 0.6) : between(0.85, 1.05);
      }
      if (i === 0 || i === m - 1) {
        e = Math.min(e, 0.85);
      }
      const y = top + step * (i + 0.5);
      const tip = root + sign * Math.min(longest * e, end ? room.right : room.left);
      const half = step * 0.53 * sign;
      const thin = step * 0.3 * sign;
      const neck = root + sign * longest * Math.min(0.12, e * 0.5);
      add(root - sign, y - half, neck, y - half, tip - sign, y - thin, tip, y, tip - sign, y + thin, neck, y + half, root - sign, y + half);
    }
  }

  // Thin streaks beside the upper and lower edge
  if (streaks) {
    for (const below of [0, 1]) {
      for (let k = 0; k < v[7 + below]; k++) {
        const a = between(x0, x0 + (x1 - x0) * 0.7);
        const b = Math.min(x1, a + (x1 - x0) * between(0.15, 0.5));
        const t = 0.9;
        const y = below ? h - (k % 2 === 0 ? top - 0.5 : 0.1) - t : (k % 2 === 0 ? top - 0.5 : 0.1);
        add(a, y + t / 2, a + 3, y, b - 3, y, b, y + t / 2, b - 3, y + t, a + 3, y + t);
      }
    }
  }
  return path;
}
