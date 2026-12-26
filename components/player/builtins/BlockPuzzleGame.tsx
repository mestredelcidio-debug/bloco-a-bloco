import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, ChevronLeft, Lock, Moon, Palette, Play, RotateCcw, Sparkles, Target, Trophy, Undo2, Volume2, VolumeX, Zap } from 'lucide-react';

type Cell = number;
type Board = Cell[][];
type Shape = { id: string; name: string; cells: [number, number][]; color: number };
type MissionType = 'lines' | 'score' | 'combos' | 'multi';
type Mode = 'campaign' | 'classic' | 'zen' | 'daily';
type ThemeName = 'ocean' | 'forest' | 'sunset' | 'lavender' | 'midnight' | 'candy' | 'ember';

const SIZE = 8;
const STORAGE_KEY = 'decix_block_haven_v1';
const SHAPES: Shape[] = [
  { id: 'single', name: 'Ponto', cells: [[0, 0]], color: 1 },
  { id: 'domino-h', name: 'Dupla', cells: [[0, 0], [0, 1]], color: 2 },
  { id: 'domino-v', name: 'Dupla vertical', cells: [[0, 0], [1, 0]], color: 2 },
  { id: 'tri-h', name: 'Trio', cells: [[0, 0], [0, 1], [0, 2]], color: 3 },
  { id: 'tri-v', name: 'Trio vertical', cells: [[0, 0], [1, 0], [2, 0]], color: 3 },
  { id: 'tri-corner', name: 'L pequeno', cells: [[0, 0], [1, 0], [1, 1]], color: 4 },
  { id: 'square', name: 'Quadrado', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: 5 },
  { id: 'line4-h', name: 'Linha 4', cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: 1 },
  { id: 'line4-v', name: 'Coluna 4', cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: 1 },
  { id: 'l4', name: 'L', cells: [[0, 0], [1, 0], [2, 0], [2, 1]], color: 2 },
  { id: 't4', name: 'T', cells: [[0, 0], [0, 1], [0, 2], [1, 1]], color: 3 },
  { id: 'z4', name: 'Z', cells: [[0, 0], [0, 1], [1, 1], [1, 2]], color: 4 },
  { id: 'plus', name: 'Cruz', cells: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], color: 5 },
  { id: 'rect3x2', name: 'Retângulo', cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], color: 2 },
  { id: 'corner5', name: 'Canto grande', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]], color: 3 }
];

const THEMES: Record<ThemeName, { label: string; board: string; empty: string; colors: string[]; accent: string }> = {
  ocean: { label: 'Oceano', board: '#101d31', empty: '#1a2a40', colors: ['#46c7df', '#3d91dc', '#6f8cf2', '#42c7a5', '#f2bd62'], accent: '#67e8f9' },
  forest: { label: 'Floresta', board: '#17291f', empty: '#243b2d', colors: ['#91c788', '#56b68a', '#d1c36a', '#76b9a4', '#dba66a'], accent: '#a7f3d0' },
  sunset: { label: 'Pôr do sol', board: '#30202c', empty: '#452b3a', colors: ['#ff9b71', '#f26d85', '#e9a3c7', '#e6bd72', '#a98be8'], accent: '#fdbaaa' },
  lavender: { label: 'Lavanda', board: '#25233a', empty: '#35324e', colors: ['#b4a4f5', '#8d9df4', '#e0a6d7', '#8ccad4', '#e8c28a'], accent: '#c4b5fd' },
  midnight: { label: 'Meia-noite', board: '#101522', empty: '#202a3c', colors: ['#70a5ff', '#8b7cf6', '#5dd6c0', '#c18cf5', '#f3c969'], accent: '#93c5fd' },
  candy: { label: 'Doce', board: '#302238', empty: '#49304f', colors: ['#ff91c8', '#9e9bff', '#7fe1e8', '#ffb17d', '#c6ed91'], accent: '#f9a8d4' },
  ember: { label: 'Brasa', board: '#2c1e1b', empty: '#49302a', colors: ['#ff9868', '#f16b54', '#e8b75d', '#c87b52', '#f4d18b'], accent: '#fdba74' }
};
const THEME_COSTS: Partial<Record<ThemeName, number>> = { midnight: 120, candy: 150, ember: 180 };

const WORLDS = [
  { name: 'Primeiros encaixes', subtitle: 'Aprenda a pensar espaço', icon: '✦' },
  { name: 'Ritmo e precisão', subtitle: 'Construa sequências', icon: '◈' },
  { name: 'Mente estratégica', subtitle: 'Planeje várias jogadas', icon: '⬡' },
  { name: 'Fluxo perfeito', subtitle: 'Domine os combos', icon: '✧' },
  { name: 'Mestre dos blocos', subtitle: 'Seu grande desafio', icon: '◆' }
];

type Level = { number: number; world: number; mission: MissionType; target: number; title: string; description: string };
function getLevel(n: number): Level {
  const world = Math.min(4, Math.floor((n - 1) / 20));
  const local = ((n - 1) % 20) + 1;
  const mission: MissionType = (['lines', 'score', 'combos', 'multi'] as MissionType[])[(local - 1) % 4];
  const tier = Math.floor((n - 1) / 10);
  const target = mission === 'lines' ? 3 + tier
    : mission === 'score' ? 450 + n * 75
    : mission === 'combos' ? 2 + Math.floor((n - 1) / 25)
    : 1 + Math.floor((n - 1) / 30);
  const labels: Record<MissionType, string> = { lines: 'Limpe linhas', score: 'Alcance a pontuação', combos: 'Faça combos', multi: 'Eliminações múltiplas' };
  const descriptions: Record<MissionType, string> = {
    lines: `Complete ${target} linhas ou colunas.`,
    score: `Some ${target.toLocaleString('pt-BR')} pontos.`,
    combos: `Faça ${target} eliminações em sequência.`,
    multi: `Elimine duas ou mais linhas de uma vez ${target} vez(es).`
  };
  return { number: n, world, mission, target, title: labels[mission], description: descriptions[mission] };
}

function getDailyLevel(): Level {
  const now = new Date();
  const day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
  const mission = (['lines', 'score', 'combos', 'multi'] as MissionType[])[day % 4];
  const target = mission === 'lines' ? 5 + (day % 4)
    : mission === 'score' ? 1200 + (day % 6) * 250
    : mission === 'combos' ? 2 + (day % 3)
    : 1 + (day % 2);
  const labels: Record<MissionType, string> = { lines: 'Limpe linhas', score: 'Alcance a pontuação', combos: 'Faça combos', multi: 'Eliminações múltiplas' };
  const descriptions: Record<MissionType, string> = {
    lines: `Complete ${target} linhas ou colunas no desafio de hoje.`,
    score: `Some ${target.toLocaleString('pt-BR')} pontos no desafio de hoje.`,
    combos: `Faça ${target} eliminações em sequência no desafio de hoje.`,
    multi: `Elimine duas ou mais linhas de uma vez ${target} vez(es).`
  };
  return { number: day, world: 0, mission, target, title: labels[mission], description: descriptions[mission] };
}

function emptyBoard(): Board { return Array.from({ length: SIZE }, () => Array(SIZE).fill(0)); }
function randomShape(pool: Shape[] = SHAPES): Shape {
  const shape = pool[Math.floor(Math.random() * pool.length)];
  return { ...shape, cells: shape.cells.map(([r, c]) => [r, c] as [number, number]), color: shape.color };
}
function fits(board: Board, shape: Shape, row: number, col: number): boolean {
  return shape.cells.every(([r, c]) => row + r >= 0 && row + r < SIZE && col + c >= 0 && col + c < SIZE && board[row + r][col + c] === 0);
}
function hasAnyFit(board: Board, shape: Shape): boolean {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (fits(board, shape, r, c)) return true;
  return false;
}
function makeBatch(board: Board, difficulty = 100): Shape[] {
  const maxCells = difficulty <= 20 ? 3 : difficulty <= 40 ? 4 : difficulty <= 60 ? 5 : 6;
  const pool = SHAPES.filter((shape) => shape.cells.length <= maxCells);
  let batch = [randomShape(pool), randomShape(pool), randomShape(pool)];
  for (let attempt = 0; attempt < 40 && !batch.some((shape) => hasAnyFit(board, shape)); attempt++) {
    batch = [randomShape(pool), randomShape(pool), randomShape(pool)];
  }
  if (!batch.some((shape) => hasAnyFit(board, shape))) {
    const fitting = pool.filter((shape) => hasAnyFit(board, shape));
    if (fitting.length) batch[0] = { ...fitting[Math.floor(Math.random() * fitting.length)] };
  }
  return batch;
}
function rotateShape(shape: Shape): Shape {
  const rotated = shape.cells.map(([r, c]) => [c, -r] as [number, number]);
  const minR = Math.min(...rotated.map(([r]) => r));
  const minC = Math.min(...rotated.map(([, c]) => c));
  return { ...shape, cells: rotated.map(([r, c]) => [r - minR, c - minC] as [number, number]) };
}
function findFit(board: Board, shape: Shape): [number, number] | null {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (fits(board, shape, r, c)) return [r, c];
  return null;
}
function clearCompleted(board: Board): { board: Board; rows: number; cols: number } {
  const fullRows = board.map((row, i) => row.every(Boolean) ? i : -1).filter((i) => i >= 0);
  const fullCols = Array.from({ length: SIZE }, (_, c) => c).filter((c) => board.every((row) => row[c] !== 0));
  const next = board.map((row) => [...row]);
  fullRows.forEach((r) => next[r].fill(0));
  fullCols.forEach((c) => next.forEach((row) => { row[c] = 0; }));
  return { board: next, rows: fullRows.length, cols: fullCols.length };
}
function playFeedback(enabled: boolean, cleared: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const context = new window.AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(cleared ? 620 : 390, context.currentTime);
    if (cleared) oscillator.frequency.exponentialRampToValueAtTime(880, context.currentTime + 0.11);
    gain.gain.setValueAtTime(0.045, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.14);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.15);
    oscillator.onended = () => { void context.close(); };
  } catch { /* áudio opcional */ }
}

function readSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

export const BlockPuzzleGame: React.FC = () => {
  const saved = useMemo(readSave, []);
  const [mode, setMode] = useState<Mode>('campaign');
  const [screen, setScreen] = useState<'home' | 'game' | 'levels' | 'stats' | 'themes'>('home');
  const [theme, setTheme] = useState<ThemeName>(saved.theme || 'ocean');
  const [coins, setCoins] = useState(Number(saved.coins || 0));
  const [unlockedThemes, setUnlockedThemes] = useState<ThemeName[]>(saved.unlockedThemes || ['ocean', 'forest', 'sunset', 'lavender']);
  const [soundOn, setSoundOn] = useState(saved.soundOn ?? false);
  const [unlocked, setUnlocked] = useState(Math.max(1, Number(saved.unlocked || 1)));
  const [levelNumber, setLevelNumber] = useState(1);
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [pieces, setPieces] = useState<Shape[]>(() => makeBatch(emptyBoard()));
  const [selected, setSelected] = useState<number | null>(null);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(Number(saved.best || 0));
  const [gamesPlayed, setGamesPlayed] = useState(Number(saved.gamesPlayed || 0));
  const [totalLines, setTotalLines] = useState(Number(saved.totalLines || 0));
  const [totalCombos, setTotalCombos] = useState(Number(saved.totalCombos || 0));
  const [placedBlocks, setPlacedBlocks] = useState(0);
  const [history, setHistory] = useState<{ board: Board; pieces: Shape[]; score: number; lines: number; combo: number; placedBlocks: number; totalLines: number; totalCombos: number; multiProgress: number }[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [levelComplete, setLevelComplete] = useState(false);
  const [lastClear, setLastClear] = useState('');
  const [notice, setNotice] = useState('');
  const [resumeAvailable, setResumeAvailable] = useState(Boolean(saved.activeGame));

  const palette = THEMES[theme];
  const level = mode === 'daily' ? getDailyLevel() : getLevel(levelNumber);

  const persist = useCallback((patch: Record<string, unknown> = {}) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...readSave(), theme, soundOn, unlocked, best, gamesPlayed, totalLines, totalCombos, coins, unlockedThemes, ...patch
      }));
    } catch { /* armazenamento local pode estar indisponível */ }
  }, [theme, soundOn, unlocked, best, gamesPlayed, totalLines, totalCombos, coins, unlockedThemes]);

  useEffect(() => { persist(); }, [persist]);

  const saveActiveGame = (activeGame: Record<string, unknown>) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readSave(), activeGame }));
      setResumeAvailable(true);
    } catch { /* a partida continua jogável mesmo sem armazenamento */ }
  };

  const resumeGame = () => {
    const active = readSave().activeGame;
    if (!active || !Array.isArray(active.board) || !Array.isArray(active.pieces)) return;
    setMode(active.mode || 'campaign');
    setLevelNumber(Number(active.levelNumber || 1));
    setBoard(active.board);
    setPieces(active.pieces);
    setScore(Number(active.score || 0));
    setLines(Number(active.lines || 0));
    setCombo(Number(active.combo || 0));
    setPlacedBlocks(Number(active.placedBlocks || 0));
    setGameOver(Boolean(active.gameOver));
    setLevelComplete(Boolean(active.levelComplete));
    setSelected(null);
    setHoverCell(null);
    setHistory([]);
    setScreen('game');
  };

  const progress = level.mission === 'lines' ? lines
    : level.mission === 'score' ? score
    : level.mission === 'combos' ? combo
    : Number(readSave().levelMultiProgress || 0);

  const startGame = (nextMode: Mode, nextLevel = 1) => {
    const fresh = emptyBoard();
    setMode(nextMode);
    setLevelNumber(nextLevel);
    setBoard(fresh);
    const firstBatch = makeBatch(fresh, nextMode === 'campaign' ? nextLevel : 100);
    setPieces(firstBatch);
    setSelected(null);
    setHoverCell(null);
    setScore(0);
    setLines(0);
    setCombo(0);
    setPlacedBlocks(0);
    setHistory([]);
    setGameOver(false);
    setLevelComplete(false);
    setLastClear('');
    setNotice('');
    saveActiveGame({ mode: nextMode, levelNumber: nextLevel, board: fresh, pieces: firstBatch, score: 0, lines: 0, combo: 0, placedBlocks: 0, gameOver: false, levelComplete: false });
    if (nextMode === 'campaign' || nextMode === 'daily') {
      try {
        const current = readSave();
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...current, levelComboStart: totalCombos, levelMultiProgress: 0 }));
      } catch { /* noop */ }
    }
    setScreen('game');
    setGamesPlayed((v) => v + 1);
  };

  const missionProgress = (nextScore: number, nextLines: number, nextCombo: number, multiProgress: number) => {
    if (mode !== 'campaign' && mode !== 'daily') return false;
    if (level.mission === 'lines') return nextLines >= level.target;
    if (level.mission === 'score') return nextScore >= level.target;
    if (level.mission === 'combos') return nextCombo >= level.target;
    return multiProgress >= level.target;
  };

  const place = (pieceIndex: number, row: number, col: number) => {
    if (gameOver || levelComplete || !pieces[pieceIndex]) return;
    const shape = pieces[pieceIndex];
    if (!fits(board, shape, row, col)) {
      setNotice('Esse encaixe não cabe. Escolha outro espaço.');
      return;
    }
    const multiBefore = Number(readSave().levelMultiProgress || 0);
    const snapshot = { board: board.map((r) => [...r]), pieces: [...pieces], score, lines, combo, placedBlocks, totalLines, totalCombos, multiProgress: multiBefore };
    setHistory((h) => [...h.slice(-19), snapshot]);
    const next = board.map((r) => [...r]);
    shape.cells.forEach(([r, c]) => { next[row + r][col + c] = shape.color; });
    const cleared = clearCompleted(next);
    const clearedCount = cleared.rows + cleared.cols;
    const nextCombo = clearedCount > 0 ? combo + 1 : 0;
    const earned = shape.cells.length * 10 + clearedCount * 120 + (clearedCount > 1 ? (clearedCount - 1) * 90 : 0) + (nextCombo > 1 && clearedCount > 0 ? nextCombo * 35 : 0);
    const nextScore = score + earned;
    const nextLines = lines + clearedCount;
    const nextTotalCombos = totalCombos + (clearedCount > 0 ? 1 : 0);
    const nextMulti = multiBefore + (clearedCount >= 2 ? 1 : 0);
    const earnedCoins = clearedCount * 3 + (clearedCount >= 2 ? 5 : 0);
    if (earnedCoins > 0) setCoins((v) => v + earnedCoins);
    playFeedback(soundOn, clearedCount > 0);
    const remaining = pieces.filter((_, i) => i !== pieceIndex);
    setBoard(cleared.board);
    setScore(nextScore);
    setLines(nextLines);
    setCombo(nextCombo);
    setTotalLines((v) => v + clearedCount);
    if (clearedCount > 0) setTotalCombos((v) => v + 1);
    setPlacedBlocks((v) => v + shape.cells.length);
    setSelected(null);
    setHoverCell(null);
    setNotice('');
    setLastClear(clearedCount ? `+${clearedCount} ${clearedCount === 1 ? 'linha' : 'linhas'} · +${earned} pontos${earnedCoins ? ` · +${earnedCoins} moedas` : ''}` : `+${earned} pontos`);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readSave(), levelMultiProgress: nextMulti }));
    } catch { /* noop */ }
    if (nextScore > best) setBest(nextScore);

    if (missionProgress(nextScore, nextLines, nextCombo, nextMulti)) {
      setLevelComplete(true);
      setCoins((v) => v + (mode === 'daily' ? 20 : 25));
      if (mode === 'campaign') setUnlocked((v) => Math.max(v, Math.min(100, levelNumber + 1)));
      saveActiveGame({ mode, levelNumber, board: cleared.board, pieces: remaining, score: nextScore, lines: nextLines, combo: nextCombo, placedBlocks: placedBlocks + shape.cells.length, gameOver: false, levelComplete: true });
      return;
    }
    if (remaining.length === 0) {
      const nextBatch = makeBatch(cleared.board, mode === 'campaign' ? levelNumber : 100);
      const isOver = !nextBatch.some((p) => hasAnyFit(cleared.board, p));
      setPieces(nextBatch);
      if (isOver) setGameOver(true);
      saveActiveGame({ mode, levelNumber, board: cleared.board, pieces: nextBatch, score: nextScore, lines: nextLines, combo: nextCombo, placedBlocks: placedBlocks + shape.cells.length, gameOver: isOver, levelComplete: false });
    } else {
      const isOver = !remaining.some((p) => hasAnyFit(cleared.board, p));
      setPieces(remaining);
      if (isOver) setGameOver(true);
      saveActiveGame({ mode, levelNumber, board: cleared.board, pieces: remaining, score: nextScore, lines: nextLines, combo: nextCombo, placedBlocks: placedBlocks + shape.cells.length, gameOver: isOver, levelComplete: false });
    }
  };

  const undo = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setBoard(previous.board);
    setPieces(previous.pieces);
    setScore(previous.score);
    setLines(previous.lines);
    setCombo(previous.combo);
    setPlacedBlocks(previous.placedBlocks);
    setTotalLines(previous.totalLines);
    setTotalCombos(previous.totalCombos);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readSave(), levelMultiProgress: previous.multiProgress })); } catch { /* noop */ }
    setHistory((h) => h.slice(0, -1));
    saveActiveGame({ mode, levelNumber, board: previous.board, pieces: previous.pieces, score: previous.score, lines: previous.lines, combo: previous.combo, placedBlocks: previous.placedBlocks, gameOver: false, levelComplete: false });
    setGameOver(false);
    setLevelComplete(false);
    setNotice('Última jogada desfeita.');
  };

  const rotateSelected = () => {
    if (selected === null || !pieces[selected]) return;
    setPieces((current) => current.map((piece, index) => index === selected ? rotateShape(piece) : piece));
    setNotice('Peça girada. Encontre o melhor encaixe.');
    setHoverCell(null);
  };
  const showHint = () => {
    const index = selected !== null && pieces[selected] ? selected : pieces.findIndex((piece) => findFit(board, piece) !== null);
    if (index < 0) { setNotice('Nenhuma peça disponível tem encaixe neste tabuleiro.'); return; }
    const position = findFit(board, pieces[index]);
    if (!position) { setNotice('Esta peça não tem encaixe possível. Escolha outra.'); return; }
    setSelected(index);
    setHoverCell(position);
    setNotice('Uma posição válida está destacada. Toque nela para encaixar.');
  };
  const buyTheme = (key: ThemeName) => {
    if (unlockedThemes.includes(key)) { setTheme(key); return; }
    const cost = THEME_COSTS[key] || 0;
    if (coins < cost) return;
    setCoins((v) => v - cost);
    setUnlockedThemes((current) => [...current, key]);
    setTheme(key);
  };
  const restart = () => startGame(mode, levelNumber);
  const nextLevel = () => {
    if (mode !== 'campaign' || levelNumber >= 100) { setScreen('home'); return; }
    startGame('campaign', levelNumber + 1);
  };

  const missionLabel = (value: number) => level.mission === 'score'
    ? `${Math.min(value, level.target).toLocaleString('pt-BR')} / ${level.target.toLocaleString('pt-BR')}`
    : `${Math.min(value, level.target)} / ${level.target}`;

  const boardCells = board.flatMap((row, r) => row.map((value, c) => {
    const preview = selected !== null && hoverCell && pieces[selected]
      ? pieces[selected].cells.some(([pr, pc]) => pr + hoverCell[0] === r && pc + hoverCell[1] === c)
      : false;
    const validPreview = selected !== null && hoverCell && pieces[selected]
      ? fits(board, pieces[selected], hoverCell[0], hoverCell[1])
      : false;
    return { value, r, c, preview, validPreview };
  }));

  const shapePreview = (shape: Shape, size = 'small') => {
    const maxR = Math.max(...shape.cells.map(([r]) => r)) + 1;
    const maxC = Math.max(...shape.cells.map(([, c]) => c)) + 1;
    return (
      <div className={`grid gap-[3px] ${size === 'large' ? 'p-1' : 'p-0.5'}`} style={{ gridTemplateColumns: `repeat(${maxC}, minmax(0, 1fr))` }}>
        {Array.from({ length: maxR * maxC }, (_, i) => {
          const r = Math.floor(i / maxC), c = i % maxC;
          const active = shape.cells.some(([sr, sc]) => sr === r && sc === c);
          return <span key={i} className={`${size === 'large' ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-3.5 h-3.5 sm:w-4 sm:h-4'} rounded-[4px]`} style={{ background: active ? palette.colors[shape.color - 1] : 'transparent', boxShadow: active ? 'inset 0 1px 0 #ffffff55, 0 2px 5px #0005' : 'none' }} />;
        })}
      </div>
    );
  };

  if (screen === 'home') return (
    <div className="w-full max-w-2xl mx-auto px-2 py-3 sm:p-5 text-slate-100">
      <div className="relative overflow-hidden rounded-[28px] border border-cyan-300/15 bg-gradient-to-br from-slate-900 via-[#10263c] to-[#111b32] p-5 sm:p-8 shadow-2xl">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-cyan-200 text-xs font-bold uppercase tracking-[0.22em]"><Sparkles className="w-4 h-4" /> DECIX ORIGINAL</div>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight">BLOCK <span className="text-cyan-300">HAVEN</span></h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">Encaixe com calma. Pense à frente. Encontre seu próprio ritmo.</p>
          <div className="mt-6 grid grid-cols-2 gap-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3"><div className="text-[10px] uppercase text-slate-400">Recorde</div><div className="mt-1 text-xl font-black">{best.toLocaleString('pt-BR')}</div></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3"><div className="text-[10px] uppercase text-slate-400">Partidas</div><div className="mt-1 text-xl font-black">{gamesPlayed}</div></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3"><div className="text-[10px] uppercase text-slate-400">Fases</div><div className="mt-1 text-xl font-black">{unlocked}/100</div></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3"><div className="text-[10px] uppercase text-slate-400">Moedas</div><div className="mt-1 text-xl font-black text-amber-200">{coins}</div></div>
          </div>
          <button onClick={() => startGame('campaign', Math.min(unlocked, 100))} className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-300 px-5 py-4 font-black text-slate-950 shadow-lg shadow-cyan-950/40 transition hover:bg-cyan-200"><Play className="w-5 h-5 fill-current" /> {unlocked > 1 ? 'CONTINUAR AVENTURA' : 'COMEÇAR AVENTURA'}</button>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button onClick={() => startGame('classic')} className="rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-xs font-bold hover:bg-white/10">Clássico infinito</button>
            <button onClick={() => startGame('daily')} className="rounded-xl border border-cyan-300/30 bg-cyan-300/10 px-3 py-3 text-xs font-bold text-cyan-100 hover:bg-cyan-300/20">Desafio diário</button>
            <button onClick={() => startGame('zen')} className="rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-xs font-bold hover:bg-white/10">Modo relaxamento</button>
          </div>
        </div>
      </div>
      {resumeAvailable && <button onClick={resumeGame} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-300/40 bg-cyan-300/10 px-4 py-3 text-sm font-bold text-cyan-100 hover:bg-cyan-300/20"><Play className="h-4 w-4"/> Continuar última partida</button>}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button onClick={() => setScreen('levels')} className="rounded-2xl border border-slate-700 bg-slate-900/80 p-3 text-left hover:border-cyan-400/50"><Target className="mb-2 h-5 w-5 text-cyan-300"/><div className="text-xs font-bold">100 fases</div><div className="text-[10px] text-slate-500">Explorar mapa</div></button>
        <button onClick={() => setScreen('themes')} className="rounded-2xl border border-slate-700 bg-slate-900/80 p-3 text-left hover:border-cyan-400/50"><Palette className="mb-2 h-5 w-5 text-violet-300"/><div className="text-xs font-bold">Aparência</div><div className="text-[10px] text-slate-500">Seu estilo</div></button>
        <button onClick={() => setScreen('stats')} className="rounded-2xl border border-slate-700 bg-slate-900/80 p-3 text-left hover:border-cyan-400/50"><BarChart3 className="mb-2 h-5 w-5 text-emerald-300"/><div className="text-xs font-bold">Estatísticas</div><div className="text-[10px] text-slate-500">Sua evolução</div></button>
      </div>
      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex items-center justify-between"><div className="font-bold text-sm">Feito para jogar no seu ritmo</div><button onClick={() => setSoundOn(!soundOn)} className="rounded-lg p-2 text-slate-400 hover:text-white" aria-label="Alternar som">{soundOn ? <Volume2 className="w-4 h-4"/> : <VolumeX className="w-4 h-4"/>}</button></div>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">Sem cronômetro no modo principal, sem vidas, sem punição por ficar ausente e com progresso salvo neste aparelho.</p>
      </div>
    </div>
  );

  if (screen === 'levels') return (
    <div className="w-full max-w-2xl mx-auto p-3 sm:p-5 text-slate-100">
      <button onClick={() => setScreen('home')} className="mb-4 flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ChevronLeft className="w-4 h-4"/> Voltar</button>
      <h2 className="text-2xl font-black">Sua jornada</h2><p className="mt-1 text-sm text-slate-400">100 desafios em cinco capítulos.</p>
      {WORLDS.map((world, wi) => (
        <section key={world.name} className="mt-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/10 text-xl text-cyan-200">{world.icon}</div><div><h3 className="font-bold">{world.name}</h3><p className="text-xs text-slate-500">{world.subtitle}</p></div><span className="ml-auto text-xs text-slate-500">{Math.max(0, Math.min(20, unlocked - wi * 20))}/20</span></div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {Array.from({ length: 20 }, (_, i) => {
              const n = wi * 20 + i + 1, open = n <= unlocked;
              return <button key={n} disabled={!open} onClick={() => startGame('campaign', n)} className={`aspect-square rounded-xl border text-sm font-black transition ${open ? n < unlocked ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20' : 'border-cyan-300/50 bg-cyan-300 text-slate-950 shadow-lg shadow-cyan-950/30' : 'border-slate-800 bg-slate-950/70 text-slate-600'}`}>{open ? n : <Lock className="mx-auto h-3.5 w-3.5"/>}</button>;
            })}
          </div>
        </section>
      ))}
    </div>
  );

  if (screen === 'themes') return (
    <div className="w-full max-w-xl mx-auto p-4 text-slate-100">
      <button onClick={() => setScreen('home')} className="mb-5 flex items-center gap-2 text-sm text-slate-400"><ChevronLeft className="w-4 h-4"/> Voltar</button>
      <h2 className="text-2xl font-black">Sua aparência</h2><p className="mt-1 text-sm text-slate-400">Escolha e mantenha seu tema favorito. Você tem <span className="font-bold text-amber-200">{coins} moedas</span>.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {(Object.keys(THEMES) as ThemeName[]).map((key) => {
          const t = THEMES[key];
          const owned = unlockedThemes.includes(key);
          const cost = THEME_COSTS[key] || 0;
          return <button key={key} disabled={!owned && coins < cost} onClick={() => buyTheme(key)} className={`rounded-2xl border p-3 text-left disabled:opacity-50 ${theme === key ? 'border-cyan-300 ring-2 ring-cyan-300/20' : 'border-slate-700'}`}>
            <div className="grid grid-cols-4 gap-1 rounded-xl p-2" style={{ background: t.board }}>{t.colors.slice(0, 4).map((color, i) => <span key={i} className="aspect-square rounded-md" style={{ background: color }}/>)}</div>
            <div className="mt-2 flex items-center justify-between text-sm font-bold">{t.label}{owned && theme === key ? <CheckCircle2 className="h-4 w-4 text-cyan-300"/> : !owned ? <span className="text-[10px] text-amber-200">{cost} moedas</span> : null}</div>
          </button>;
        })}
      </div>
    </div>
  );

  if (screen === 'stats') return (
    <div className="w-full max-w-xl mx-auto p-4 text-slate-100">
      <button onClick={() => setScreen('home')} className="mb-5 flex items-center gap-2 text-sm text-slate-400"><ChevronLeft className="w-4 h-4"/> Voltar</button>
      <h2 className="text-2xl font-black">Sua evolução</h2><p className="mt-1 text-sm text-slate-400">Seus números ficam salvos neste aparelho.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {[[ 'Recorde', best.toLocaleString('pt-BR'), Trophy ], ['Partidas iniciadas', gamesPlayed, Play], ['Linhas eliminadas', totalLines, Target], ['Combos realizados', totalCombos, Zap], ['Moedas', coins, Sparkles]].map(([label, value, Icon]: any) => <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900 p-4"><Icon className="mb-3 h-5 w-5 text-cyan-300"/><div className="text-2xl font-black">{value}</div><div className="mt-1 text-xs text-slate-500">{label}</div></div>)}
      </div>
      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4"><div className="text-sm font-bold">Aventura desbloqueada</div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-300" style={{ width: `${unlocked}%` }}/></div><div className="mt-2 text-xs text-slate-400">{unlocked} de 100 fases liberadas</div></div>
      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div className="mb-3 text-sm font-bold">Conquistas</div>
        <div className="grid grid-cols-2 gap-2">
          {[
            ['Primeira linha', 'Elimine sua primeira linha ou coluna.', totalLines >= 1],
            ['Sequência', 'Consiga cinco eliminações em sequência.', totalCombos >= 5],
            ['Persistência', 'Inicie dez partidas.', gamesPlayed >= 10],
            ['Colecionador', 'Desbloqueie seis temas.', unlockedThemes.length >= 6],
            ['Mestre dos blocos', 'Libere as 100 fases.', unlocked >= 100]
          ].map(([name, description, done]: any) => <div key={name} className={`rounded-xl border p-3 ${done ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-slate-800 bg-slate-950/40'}`}><div className="flex items-center gap-2 text-xs font-bold">{done ? <CheckCircle2 className="h-4 w-4 text-emerald-300"/> : <Lock className="h-4 w-4 text-slate-600"/>}{name}</div><div className="mt-1 text-[10px] leading-relaxed text-slate-500">{description}</div></div>)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-xl px-1 py-2 text-slate-100 sm:px-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button onClick={() => setScreen('home')} className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-300"><ChevronLeft className="h-4 w-4"/> Sair</button>
        <div className="text-center"><div className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">{mode === 'campaign' ? `FASE ${levelNumber} · ${WORLDS[level.world].name}` : mode === 'daily' ? 'DESAFIO DIÁRIO' : mode === 'zen' ? 'MODO RELAXAMENTO' : 'MODO CLÁSSICO'}</div><div className="text-xs text-slate-500">{mode === 'campaign' ? level.title : 'Sem limite de tempo'}</div></div>
        <button onClick={() => setSoundOn(!soundOn)} className="rounded-xl border border-slate-700 bg-slate-900 p-2 text-slate-300" aria-label="Alternar som">{soundOn ? <Volume2 className="h-4 w-4"/> : <VolumeX className="h-4 w-4"/>}</button>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-center"><div className="text-[9px] uppercase tracking-wider text-slate-500">Pontuação</div><div className="text-lg font-black tabular-nums">{score.toLocaleString('pt-BR')}</div></div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-center"><div className="text-[9px] uppercase tracking-wider text-slate-500">Linhas</div><div className="text-lg font-black tabular-nums">{lines}</div></div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-center"><div className="text-[9px] uppercase tracking-wider text-slate-500">Combo</div><div className="text-lg font-black tabular-nums text-cyan-300">×{combo}</div></div>
      </div>

      {(mode === 'campaign' || mode === 'daily') && <div className="mb-3 rounded-xl border border-cyan-300/15 bg-cyan-300/5 p-3"><div className="flex items-center justify-between gap-2"><div className="text-xs font-bold text-cyan-100">{level.description}</div><div className="whitespace-nowrap text-xs font-black text-cyan-200">{missionLabel(progress)}</div></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-cyan-300 transition-all" style={{ width: `${Math.min(100, progress / level.target * 100)}%` }}/></div></div>}

      <div className="rounded-[22px] border border-slate-700/80 p-2.5 shadow-2xl" style={{ background: palette.board }}>
        <div className="grid grid-cols-8 gap-[4px] sm:gap-[5px]">
          {boardCells.map(({ value, r, c, preview, validPreview }) => <button key={`${r}-${c}`} onMouseEnter={() => setHoverCell([r, c])} onMouseLeave={() => setHoverCell(null)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const index = Number(e.dataTransfer.getData('text/plain')); if (Number.isInteger(index)) place(index, r, c); }} onClick={() => selected !== null && place(selected, r, c)} className="aspect-square min-w-0 rounded-[4px] sm:rounded-[6px] transition-colors duration-100" style={{ background: value ? palette.colors[value - 1] : preview ? validPreview ? palette.accent : '#fb7185' : palette.empty, boxShadow: value || (preview && validPreview) ? 'inset 0 1px 0 #ffffff55, 0 2px 5px #0005' : 'inset 0 1px 2px #0003', outline: preview && !validPreview ? '1px solid #fb7185' : 'none' }} aria-label={`Linha ${r + 1}, coluna ${c + 1}`}/>)}
        </div>
      </div>

      <div className="mt-3 flex min-h-6 items-center justify-center text-center text-xs font-semibold text-cyan-200">{notice || lastClear || (selected === null ? 'Escolha uma peça e toque no tabuleiro para encaixar.' : `Peça selecionada: ${pieces[selected]?.name}. Escolha onde colocar.`)}</div>

      <div className="mt-2 grid grid-cols-3 gap-2">
        {pieces.map((piece, i) => <button key={piece.id + '-' + i} draggable onDragStart={(e) => { setSelected(i); e.dataTransfer.setData('text/plain', String(i)); }} onClick={() => setSelected(selected === i ? null : i)} className={`flex min-h-[88px] flex-col items-center justify-center rounded-2xl border p-2 transition ${selected === i ? 'border-cyan-300 bg-cyan-300/10 ring-2 ring-cyan-300/20' : 'border-slate-700 bg-slate-900/90 hover:border-slate-500'}`}><div className="flex h-12 items-center justify-center">{shapePreview(piece)}</div><span className="mt-1 text-[10px] font-semibold text-slate-400">{piece.name}</span></button>)}
        {pieces.length === 0 && <div className="col-span-3 rounded-xl border border-slate-700 bg-slate-900 p-4 text-center text-xs text-slate-400">Preparando próximas peças…</div>}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button onClick={undo} disabled={!history.length || levelComplete} className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 py-3 text-xs font-bold text-slate-300 disabled:opacity-30"><Undo2 className="h-4 w-4"/> Desfazer</button>
        <button onClick={rotateSelected} disabled={selected === null} className="flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-3 text-[10px] font-bold text-slate-300 disabled:opacity-30">↻ Girar</button>
        <button onClick={showHint} className="flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-3 text-[10px] font-bold text-slate-300"><Sparkles className="h-3.5 w-3.5"/> Dica</button>
        <button onClick={restart} className="flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2 py-3 text-[10px] font-bold text-slate-300"><RotateCcw className="h-3.5 w-3.5"/> Reiniciar</button>
      </div>

      {(gameOver || levelComplete) && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"><div className="w-full max-w-sm rounded-3xl border border-cyan-300/20 bg-[#101d31] p-6 text-center shadow-2xl">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cyan-300/10">{levelComplete ? <Trophy className="h-7 w-7 text-cyan-200"/> : <Moon className="h-7 w-7 text-cyan-200"/>}</div>
        <h3 className="mt-4 text-2xl font-black">{levelComplete ? 'Desafio concluído!' : 'Fim de jogo'}</h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{levelComplete ? `Você dominou a fase ${levelNumber}. Sua próxima conquista está esperando.` : 'O tabuleiro ficou sem encaixes disponíveis. Sua partida foi salva nas estatísticas.'}</p>
        <div className="mt-4 rounded-2xl bg-slate-950/60 p-4"><div className="text-[10px] uppercase text-slate-500">Pontuação final</div><div className="text-3xl font-black text-cyan-200">{score.toLocaleString('pt-BR')}</div><div className="mt-1 text-xs text-slate-500">{lines} linhas eliminadas · {placedBlocks} blocos colocados</div></div>
        {levelComplete ? <button onClick={nextLevel} className="mt-4 w-full rounded-xl bg-cyan-300 px-4 py-3 font-black text-slate-950">{mode === 'daily' ? 'Concluir desafio' : levelNumber === 100 ? 'Concluir jornada' : 'Próxima fase'}</button> : <button onClick={restart} className="mt-4 w-full rounded-xl bg-cyan-300 px-4 py-3 font-black text-slate-950">Tentar novamente</button>}
        <button onClick={() => setScreen('home')} className="mt-2 w-full rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300">Voltar ao menu</button>
      </div></div>}
    </div>
  );
};
