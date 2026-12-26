export interface BlockShape {
  id: string;
  name: string;
  cells: [number, number][]; // [row, col]
  colorKey: BlockColorKey;
  weight: number;
}

export type BlockColorKey =
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'indigo'
  | 'teal'
  | 'violet';

export interface BlockPalette {
  bg: string;
  border: string;
  highlight: string;
  shadow: string;
  glow: string;
}

export const BLOCK_PALETTES: Record<BlockColorKey, BlockPalette> = {
  sky: {
    bg: '#0ea5e9',
    border: '#38bdf8',
    highlight: 'rgba(255,255,255,0.28)',
    shadow: '#0369a1',
    glow: 'rgba(14,165,233,0.45)',
  },
  emerald: {
    bg: '#10b981',
    border: '#34d399',
    highlight: 'rgba(255,255,255,0.26)',
    shadow: '#047857',
    glow: 'rgba(16,185,129,0.45)',
  },
  amber: {
    bg: '#f59e0b',
    border: '#fbbf24',
    highlight: 'rgba(255,255,255,0.32)',
    shadow: '#b45309',
    glow: 'rgba(245,158,11,0.45)',
  },
  rose: {
    bg: '#f43f5e',
    border: '#fb7185',
    highlight: 'rgba(255,255,255,0.26)',
    shadow: '#be123c',
    glow: 'rgba(244,63,94,0.45)',
  },
  indigo: {
    bg: '#6366f1',
    border: '#818cf8',
    highlight: 'rgba(255,255,255,0.26)',
    shadow: '#4338ca',
    glow: 'rgba(99,102,241,0.45)',
  },
  teal: {
    bg: '#14b8a6',
    border: '#2dd4bf',
    highlight: 'rgba(255,255,255,0.28)',
    shadow: '#0f766e',
    glow: 'rgba(20,184,166,0.45)',
  },
  violet: {
    bg: '#8b5cf6',
    border: '#a78bfa',
    highlight: 'rgba(255,255,255,0.26)',
    shadow: '#6d28d9',
    glow: 'rgba(139,92,246,0.45)',
  },
};

export interface TrayPiece {
  uid: string;
  shape: BlockShape;
  placed: boolean;
}

export type BoardCell = BlockColorKey | null;

const RAW_SHAPES: BlockShape[] = [
  // Monomino
  { id: 'dot', name: 'Ponto', cells: [[0, 0]], colorKey: 'amber', weight: 3 },

  // Dominoes
  { id: 'h2', name: 'Barra 2H', cells: [[0, 0], [0, 1]], colorKey: 'sky', weight: 5 },
  { id: 'v2', name: 'Barra 2V', cells: [[0, 0], [1, 0]], colorKey: 'sky', weight: 5 },

  // Triominoes
  { id: 'h3', name: 'Barra 3H', cells: [[0, 0], [0, 1], [0, 2]], colorKey: 'teal', weight: 5 },
  { id: 'v3', name: 'Barra 3V', cells: [[0, 0], [1, 0], [2, 0]], colorKey: 'teal', weight: 5 },
  { id: 'c1', name: 'Canto', cells: [[0, 0], [1, 0], [1, 1]], colorKey: 'emerald', weight: 4 },
  { id: 'c2', name: 'Canto', cells: [[0, 0], [0, 1], [1, 0]], colorKey: 'emerald', weight: 4 },
  { id: 'c3', name: 'Canto', cells: [[0, 0], [0, 1], [1, 1]], colorKey: 'emerald', weight: 4 },
  { id: 'c4', name: 'Canto', cells: [[0, 1], [1, 0], [1, 1]], colorKey: 'emerald', weight: 4 },

  // Lines 4 & 5
  { id: 'h4', name: 'Barra 4H', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], colorKey: 'indigo', weight: 4 },
  { id: 'v4', name: 'Barra 4V', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], colorKey: 'indigo', weight: 4 },
  { id: 'h5', name: 'Barra 5H', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], colorKey: 'rose', weight: 2 },
  { id: 'v5', name: 'Barra 5V', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], colorKey: 'rose', weight: 2 },

  // Squares
  { id: 'sq2', name: 'Bloco 2x2', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], colorKey: 'amber', weight: 6 },
  {
    id: 'sq3',
    name: 'Bloco 3x3',
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 0], [2, 1], [2, 2],
    ],
    colorKey: 'rose',
    weight: 2,
  },

  // Big L corners (3x3)
  { id: 'bl1', name: 'L Grande', cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], colorKey: 'violet', weight: 3 },
  { id: 'bl2', name: 'L Grande', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], colorKey: 'violet', weight: 3 },
  { id: 'bl3', name: 'L Grande', cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], colorKey: 'violet', weight: 3 },
  { id: 'bl4', name: 'L Grande', cells: [[0, 2], [1, 2], [2, 0], [2, 1], [2, 2]], colorKey: 'violet', weight: 3 },

  // L & J (tetrominoes)
  { id: 'l1', name: 'L', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], colorKey: 'indigo', weight: 3 },
  { id: 'j1', name: 'J', cells: [[0, 1], [1, 1], [2, 0], [2, 1]], colorKey: 'indigo', weight: 3 },
  { id: 'l2', name: 'L', cells: [[0, 0], [0, 1], [0, 2], [1, 0]], colorKey: 'indigo', weight: 3 },
  { id: 'j2', name: 'J', cells: [[0, 0], [0, 1], [0, 2], [1, 2]], colorKey: 'indigo', weight: 3 },

  // T shapes
  { id: 't1', name: 'T', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], colorKey: 'violet', weight: 3 },
  { id: 't2', name: 'T', cells: [[0, 1], [1, 0], [1, 1], [1, 2]], colorKey: 'violet', weight: 3 },
  { id: 't3', name: 'T', cells: [[0, 0], [1, 0], [1, 1], [2, 0]], colorKey: 'violet', weight: 3 },
  { id: 't4', name: 'T', cells: [[0, 1], [1, 0], [1, 1], [2, 1]], colorKey: 'violet', weight: 3 },

  // S & Z shapes
  { id: 's1', name: 'S', cells: [[0, 1], [0, 2], [1, 0], [1, 1]], colorKey: 'emerald', weight: 3 },
  { id: 'z1', name: 'Z', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], colorKey: 'rose', weight: 3 },
  { id: 's2', name: 'S', cells: [[0, 0], [1, 0], [1, 1], [2, 1]], colorKey: 'teal', weight: 3 },
  { id: 'z2', name: 'Z', cells: [[0, 1], [1, 0], [1, 1], [2, 0]], colorKey: 'amber', weight: 3 },
];

const TOTAL_WEIGHT = RAW_SHAPES.reduce((acc, s) => acc + s.weight, 0);

let uidCounter = 1;

function pickRandomShape(): BlockShape {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const shape of RAW_SHAPES) {
    r -= shape.weight;
    if (r <= 0) return shape;
  }
  return RAW_SHAPES[0];
}

export function getShapeDimensions(shape: BlockShape): { rows: number; cols: number } {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of shape.cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

export function createEmptyBoard(size: number): BoardCell[][] {
  return Array.from({ length: size }, () => Array<BoardCell>(size).fill(null));
}

export function canPlaceShape(board: BoardCell[][], shape: BlockShape, anchorR: number, anchorC: number): boolean {
  const size = board.length;
  for (const [dr, dc] of shape.cells) {
    const r = anchorR + dr;
    const c = anchorC + dc;
    if (r < 0 || r >= size || c < 0 || c >= size) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function canShapeFitAnywhere(board: BoardCell[][], shape: BlockShape): boolean {
  const size = board.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (canPlaceShape(board, shape, r, c)) return true;
    }
  }
  return false;
}

export function dealTray(board?: BoardCell[][]): TrayPiece[] {
  const pieces: TrayPiece[] = [];
  for (let i = 0; i < 3; i++) {
    const shape = pickRandomShape();
    pieces.push({
      uid: `piece-${Date.now()}-${uidCounter++}`,
      shape,
      placed: false,
    });
  }

  // Ensure at least one piece can fit if board is provided and nearly full
  if (board && !pieces.some((p) => canShapeFitAnywhere(board, p.shape))) {
    const fitting = RAW_SHAPES.filter((s) => canShapeFitAnywhere(board, s));
    if (fitting.length > 0) {
      const replacement = fitting[Math.floor(Math.random() * fitting.length)];
      pieces[0] = {
        uid: `piece-${Date.now()}-${uidCounter++}`,
        shape: replacement,
        placed: false,
      };
    }
  }

  return pieces;
}

export function getCompletedLines(board: BoardCell[][]): { rows: number[]; cols: number[] } {
  const size = board.length;
  const rows: number[] = [];
  const cols: number[] = [];

  for (let r = 0; r < size; r++) {
    if (board[r].every((cell) => cell !== null)) {
      rows.push(r);
    }
  }
  for (let c = 0; c < size; c++) {
    let full = true;
    for (let r = 0; r < size; r++) {
      if (board[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }

  return { rows, cols };
}

export function simulatePlacementLines(
  board: BoardCell[][],
  shape: BlockShape,
  anchorR: number,
  anchorC: number
): { rows: number[]; cols: number[] } {
  if (!canPlaceShape(board, shape, anchorR, anchorC)) {
    return { rows: [], cols: [] };
  }
  const clone = board.map((row) => [...row]);
  for (const [dr, dc] of shape.cells) {
    clone[anchorR + dr][anchorC + dc] = shape.colorKey;
  }
  return getCompletedLines(clone);
}

export function isBoardEmpty(board: BoardCell[][]): boolean {
  return board.every((row) => row.every((cell) => cell === null));
}

// Lightweight Web Audio API synthesizer for tactile block sounds
class BlockAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playPickup() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.055);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playPlace() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playInvalid() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.08);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playClear(lines: number, combo: number) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreqs = [523.25, 659.25, 783.99, 1046.5, 1174.66];
    const pitchBoost = Math.min(combo - 1, 5) * 45;
    const count = Math.min(baseFreqs.length, Math.max(2, lines + 1));

    for (let i = 0; i < count; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + i * 0.045;
      osc.frequency.setValueAtTime(baseFreqs[i] + pitchBoost, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    }
  }

  public playGameOver() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.34);
    });
  }
}

export const blockAudio = new BlockAudio();
