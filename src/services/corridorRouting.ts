/**
 * توجيه داخلي واعٍ بالممرات:
 * عقد الرسم (أبواب/عقد ملاحة) تقع في منتصف القاعات، والرسوم الحالية تعتمد على عمود
 * ممر واحد لكل دور؛ لذلك نصحّح مسار الرسم بمسار فعلي داخل المساحة الحرة بين القاعات
 * (الممرات) على شبكة إحداثيات، ثم نبسّطه بخطوط رؤية.
 */

type Pt = [number, number];

export interface CorridorZone {
  id: string;
  points: string;
}

const parsePolygon = (points: string): Pt[] =>
  String(points || '')
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(',').map(Number) as Pt)
    .filter((p) => p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]));

const pointInPolygon = (x: number, y: number, poly: Pt[]): boolean => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const distance = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/**
 * يبني مسارًا من البداية إلى الوجهة داخل المساحة الحرة (خارج حدود القاعات الأخرى).
 * يعيد قائمة نقاط مبسّطة، أو null إذا تعذّر إيجاد مسار حر.
 */
export function routeThroughCorridors(
  start: Pt,
  end: Pt,
  zones: CorridorZone[],
  destinationZoneId?: string | null
): Pt[] | null {
  const polygons = zones
    .filter((z) => z.id !== destinationZoneId)
    .map((z) => ({ id: z.id, poly: parsePolygon(z.points) }))
    .filter((z) => z.poly.length >= 3);
  if (!polygons.length) return null;

  let minX = Math.min(start[0], end[0]);
  let maxX = Math.max(start[0], end[0]);
  let minY = Math.min(start[1], end[1]);
  let maxY = Math.max(start[1], end[1]);
  for (const { poly } of polygons) {
    for (const [x, y] of poly) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }

  const cell = Math.max(16, Math.min(60, Math.max(maxX - minX, maxY - minY) / 220));
  const pad = cell * 2;
  minX -= pad; minY -= pad; maxX += pad; maxY += pad;

  const cols = Math.ceil((maxX - minX) / cell) + 1;
  const rows = Math.ceil((maxY - minY) / cell) + 1;
  if (cols * rows > 400000) return null;

  // القاعات التي تحتوي البداية أو النهاية تُعتبر سالكة (نقطة الدخول/الخروج)
  const passable = new Set<string>();
  for (const { id, poly } of polygons) {
    if (pointInPolygon(start[0], start[1], poly) || pointInPolygon(end[0], end[1], poly)) passable.add(id);
  }

  const blocked = new Uint8Array(cols * rows);
  const toCol = (x: number) => Math.round((x - minX) / cell);
  const toRow = (y: number) => Math.round((y - minY) / cell);
  for (let r = 0; r < rows; r++) {
    const y = minY + r * cell;
    for (let c = 0; c < cols; c++) {
      const x = minX + c * cell;
      for (const { id, poly } of polygons) {
        if (passable.has(id)) continue;
        if (pointInPolygon(x, y, poly)) { blocked[r * cols + c] = 1; break; }
      }
    }
  }

  const startC = toCol(start[0]), startR = toRow(start[1]);
  const endC = toCol(end[0]), endR = toRow(end[1]);
  if (startC < 0 || startR < 0 || startC >= cols || startR >= rows) return null;
  if (endC < 0 || endR < 0 || endC >= cols || endR >= rows) return null;

  const idx = (c: number, r: number) => r * cols + c;
  const open = new MinHeap();
  const gScore = new Float64Array(cols * rows).fill(Infinity);
  const cameFrom = new Int32Array(cols * rows).fill(-1);
  const startIdx = idx(startC, startR);
  const endIdx = idx(endC, endR);
  gScore[startIdx] = 0;
  open.push(startIdx, distance([start[0], start[1]], [end[0], end[1]]));

  const DIRS = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1]
  ];

  let found = false;
  const limit = cols * rows * 8;
  let guard = 0;
  while (open.size && guard++ < limit) {
    const current = open.pop();
    if (current === endIdx) { found = true; break; }
    const cc = current % cols;
    const cr = Math.floor(current / cols);
    for (const [dx, dy] of DIRS) {
      const nc = cc + dx;
      const nr = cr + dy;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const ni = idx(nc, nr);
      if (blocked[ni]) continue;
      if (dx !== 0 && dy !== 0) {
        if (blocked[idx(cc + dx, cr)] || blocked[idx(cc, cr + dy)]) continue;
      }
      const step = dx !== 0 && dy !== 0 ? 1.4142 : 1;
      const tentative = gScore[current] + step;
      if (tentative < gScore[ni]) {
        gScore[ni] = tentative;
        cameFrom[ni] = current;
        const h = Math.hypot(nc - endC, nr - endR);
        open.push(ni, tentative + h);
      }
    }
  }
  if (!found) return null;

  const raw: Pt[] = [];
  let cur = endIdx;
  while (cur !== -1) {
    raw.push([minX + (cur % cols) * cell, minY + Math.floor(cur / cols) * cell]);
    cur = cameFrom[cur];
  }
  raw.reverse();
  raw[0] = start;
  raw[raw.length - 1] = end;

  // تبسيط المسار: نحتفظ فقط بالزوايا التي تحتاجها خطوط الرؤية
  const isFree = (a: Pt, b: Pt) => {
    const steps = Math.max(2, Math.ceil(distance(a, b) / (cell / 2)));
    for (let i = 0; i <= steps; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / steps;
      const y = a[1] + ((b[1] - a[1]) * i) / steps;
      for (const { id, poly } of polygons) {
        if (passable.has(id)) continue;
        if (pointInPolygon(x, y, poly)) return false;
      }
    }
    return true;
  };

  const simplified: Pt[] = [raw[0]];
  let anchor = 0;
  while (anchor < raw.length - 1) {
    let next = raw.length - 1;
    for (let j = raw.length - 1; j > anchor; j--) {
      if (isFree(raw[anchor], raw[j])) { next = j; break; }
    }
    simplified.push(raw[next]);
    anchor = next;
  }
  return simplified;
}

/** أولوية بسيطة (Min-Heap) لحساب A* */
class MinHeap {
  private items: Array<{ value: number; priority: number }> = [];
  get size() { return this.items.length; }
  push(value: number, priority: number) {
    this.items.push({ value, priority });
    let i = this.items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.items[parent].priority <= this.items[i].priority) break;
      [this.items[parent], this.items[i]] = [this.items[i], this.items[parent]];
      i = parent;
    }
  }
  pop(): number {
    const top = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length) {
      this.items[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1; const r = l + 1;
        let smallest = i;
        if (l < this.items.length && this.items[l].priority < this.items[smallest].priority) smallest = l;
        if (r < this.items.length && this.items[r].priority < this.items[smallest].priority) smallest = r;
        if (smallest === i) break;
        [this.items[smallest], this.items[i]] = [this.items[i], this.items[smallest]];
        i = smallest;
      }
    }
    return top.value;
  }
}
