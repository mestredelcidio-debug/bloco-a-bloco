import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { RotateCcw, Volume2, VolumeX, Trophy, HelpCircle } from 'lucide-react';
import {
  BoardCell,
  BlockPalette,
  BLOCK_PALETTES,
  TrayPiece,
  createEmptyBoard,
  dealTray,
  getShapeDimensions,
  canPlaceShape,
  canShapeFitAnywhere,
  getCompletedLines,
  simulatePlacementLines,
  isBoardEmpty,
  blockAudio,
} from './blockPuzzleData.js';

type GamePhase = 'PLAYING' | 'GAME_OVER';
type BoardSize = 8 | 10;

interface DragState {
  pieceUid: string;
  pointerX: number;
  pointerY: number;
  cellSize: number;
  isTouch: boolean;
}

interface FloatingText {
  id: number;
  text: string;
  subtext?: string;
}

const getBestKey = (size: BoardSize) => `decix_blocos_best_${size}`;
const SOUND_KEY = 'decix_blocos_sound';

function loadBest(size: BoardSize): number {
  try {
    return parseInt(localStorage.getItem(getBestKey(size)) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(size: BoardSize, val: number) {
  try {
    localStorage.setItem(getBestKey(size), String(val));
  } catch {
    // ignore storage errors
  }
}

function getTileStyle(palette: BlockPalette): React.CSSProperties {
  return {
    backgroundColor: palette.bg,
    boxShadow: `inset 0 2px 0 ${palette.highlight}, inset 0 -3px 0 ${palette.shadow}, 0 2px 4px rgba(0,0,0,0.28)`,
    border: `1px solid ${palette.border}`,
  };
}

export const BlockPuzzleGame: React.FC<{ onGameComplete?: (score: number) => void }> = ({
  onGameComplete,
}) => {
  const [boardSize, setBoardSize] = useState<BoardSize>(8);
  const [board, setBoard] = useState<BoardCell[][]>(() => createEmptyBoard(8));
  const [tray, setTray] = useState<TrayPiece[]>(() => dealTray());
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => loadBest(8));
  const [linesCleared, setLinesCleared] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [phase, setPhase] = useState<GamePhase>('PLAYING');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SOUND_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [showHelp, setShowHelp] = useState(false);

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hoverAnchor, setHoverAnchor] = useState<{ r: number; c: number } | null>(null);
  const [clearingCells, setClearingCells] = useState<Set<string>>(new Set());
  const [justPlacedCells, setJustPlacedCells] = useState<Set<string>>(new Set());
  const [floating, setFloating] = useState<FloatingText | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const floatingIdRef = useRef(1);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const placeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const floatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    blockAudio.setEnabled(soundEnabled);
    try {
      localStorage.setItem(SOUND_KEY, String(soundEnabled));
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      if (placeTimerRef.current) clearTimeout(placeTimerRef.current);
      if (floatTimerRef.current) clearTimeout(floatTimerRef.current);
    };
  }, []);

  const showFloating = useCallback((text: string, subtext?: string) => {
    if (floatTimerRef.current) clearTimeout(floatTimerRef.current);
    setFloating({ id: floatingIdRef.current++, text, subtext });
    floatTimerRef.current = setTimeout(() => setFloating(null), 950);
  }, []);

  const resetGame = useCallback(
    (nextSize: BoardSize = boardSize) => {
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      if (placeTimerRef.current) clearTimeout(placeTimerRef.current);
      const freshBoard = createEmptyBoard(nextSize);
      setBoardSize(nextSize);
      setBoard(freshBoard);
      setTray(dealTray(freshBoard));
      setScore(0);
      setBestScore(loadBest(nextSize));
      setLinesCleared(0);
      setCombo(0);
      setMaxCombo(0);
      setPhase('PLAYING');
      setSelectedUid(null);
      setDrag(null);
      setHoverAnchor(null);
      setClearingCells(new Set());
      setJustPlacedCells(new Set());
      setFloating(null);
    },
    [boardSize]
  );

  // Piece currently active (either being dragged or clicked-to-select)
  const activePiece = useMemo(() => {
    const uid = drag?.pieceUid || selectedUid;
    if (!uid) return null;
    return tray.find((p) => p.uid === uid && !p.placed) || null;
  }, [drag, selectedUid, tray]);

  // Which cells each tray piece can fit on
  const fitMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const p of tray) {
      map.set(p.uid, !p.placed && canShapeFitAnywhere(board, p.shape));
    }
    return map;
  }, [board, tray]);

  // Ghost preview + line-clear anticipation
  const preview = useMemo(() => {
    if (!activePiece || !hoverAnchor) {
      return { cells: new Set<string>(), valid: false, clearRows: new Set<number>(), clearCols: new Set<number>() };
    }
    const valid = canPlaceShape(board, activePiece.shape, hoverAnchor.r, hoverAnchor.c);
    const cells = new Set<string>();
    for (const [dr, dc] of activePiece.shape.cells) {
      const r = hoverAnchor.r + dr;
      const c = hoverAnchor.c + dc;
      if (r >= 0 && r < boardSize && c >= 0 && c < boardSize) {
        cells.add(`${r}-${c}`);
      }
    }
    if (!valid) {
      return { cells, valid: false, clearRows: new Set<number>(), clearCols: new Set<number>() };
    }
    const willClear = simulatePlacementLines(board, activePiece.shape, hoverAnchor.r, hoverAnchor.c);
    return {
      cells,
      valid: true,
      clearRows: new Set(willClear.rows),
      clearCols: new Set(willClear.cols),
    };
  }, [activePiece, hoverAnchor, board, boardSize]);

  // Commit placing a piece
  const commitPlace = useCallback(
    (piece: TrayPiece, anchorR: number, anchorC: number) => {
      if (phase !== 'PLAYING') return false;
      if (!canPlaceShape(board, piece.shape, anchorR, anchorC)) {
        blockAudio.playInvalid();
        return false;
      }

      const nextBoard = board.map((row) => [...row]);
      const placedSet = new Set<string>();
      for (const [dr, dc] of piece.shape.cells) {
        const r = anchorR + dr;
        const c = anchorC + dc;
        nextBoard[r][c] = piece.shape.colorKey;
        placedSet.add(`${r}-${c}`);
      }

      setJustPlacedCells(placedSet);
      if (placeTimerRef.current) clearTimeout(placeTimerRef.current);
      placeTimerRef.current = setTimeout(() => setJustPlacedCells(new Set()), 220);

      const { rows, cols } = getCompletedLines(nextBoard);
      const totalCleared = rows.length + cols.length;
      const placedPts = piece.shape.cells.length * 10;

      let nextCombo = combo;
      let bonusPts = 0;

      if (totalCleared > 0) {
        nextCombo = combo + 1;
        const lineBonus = totalCleared * totalCleared * 100;
        const comboBonus = nextCombo > 1 ? (nextCombo - 1) * 50 : 0;
        bonusPts = lineBonus + comboBonus;

        const clearSet = new Set<string>();
        rows.forEach((r) => {
          for (let c = 0; c < boardSize; c++) clearSet.add(`${r}-${c}`);
        });
        cols.forEach((c) => {
          for (let r = 0; r < boardSize; r++) clearSet.add(`${r}-${c}`);
        });

        setClearingCells(clearSet);
        rows.forEach((r) => {
          for (let c = 0; c < boardSize; c++) nextBoard[r][c] = null;
        });
        cols.forEach((c) => {
          for (let r = 0; r < boardSize; r++) nextBoard[r][c] = null;
        });

        const allCleared = isBoardEmpty(nextBoard);
        if (allCleared) {
          bonusPts += 500;
        }

        blockAudio.playClear(totalCleared, nextCombo);
        setLinesCleared((prev) => prev + totalCleared);
        setMaxCombo((prev) => Math.max(prev, nextCombo));

        if (allCleared) {
          showFloating(`+${placedPts + bonusPts}`, 'Tabuleiro limpo!');
        } else if (nextCombo > 1) {
          showFloating(`+${placedPts + bonusPts}`, `Combo x${nextCombo}`);
        } else if (totalCleared > 1) {
          showFloating(`+${placedPts + bonusPts}`, `${totalCleared} linhas`);
        } else {
          showFloating(`+${placedPts + bonusPts}`);
        }

        if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
        clearTimerRef.current = setTimeout(() => setClearingCells(new Set()), 260);
      } else {
        nextCombo = 0;
        blockAudio.playPlace();
      }

      setCombo(nextCombo);
      const nextScore = score + placedPts + bonusPts;
      setScore(nextScore);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        saveBest(boardSize, nextScore);
      }

      setBoard(nextBoard);
      setSelectedUid(null);
      setHoverAnchor(null);

      // Update tray or deal fresh set of 3
      let nextTray = tray.map((p) => (p.uid === piece.uid ? { ...p, placed: true } : p));
      if (nextTray.every((p) => p.placed)) {
        nextTray = dealTray(nextBoard);
      }
      setTray(nextTray);

      // Check game over against remaining tray pieces
      const hasMove = nextTray.some((p) => !p.placed && canShapeFitAnywhere(nextBoard, p.shape));
      if (!hasMove) {
        setPhase('GAME_OVER');
        blockAudio.playGameOver();
        if (onGameComplete) onGameComplete(nextScore);
      }

      return true;
    },
    [phase, board, boardSize, combo, score, bestScore, tray, showFloating, onGameComplete]
  );

  // Convert pointer screen coordinates into board anchor [r, c]
  const computeAnchorFromPointer = useCallback(
    (clientX: number, clientY: number, piece: TrayPiece, isTouch: boolean) => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const pad = 8; // matches board inner padding
      const innerW = rect.width - pad * 2;
      const innerH = rect.height - pad * 2;
      const cellW = innerW / boardSize;
      const cellH = innerH / boardSize;
      const { rows, cols } = getShapeDimensions(piece.shape);

      // Lift dragged piece slightly above finger on touch so player sees placement clearly
      const liftY = isTouch ? cellH * Math.max(1.6, rows * 0.85) : 0;
      const localX = clientX - rect.left - pad;
      const localY = clientY - rect.top - pad - liftY;

      const anchorC = Math.round(localX / cellW - cols / 2);
      const anchorR = Math.round(localY / cellH - rows / 2);

      // Only show preview when pointer is near/inside the board
      const outside =
        localX < -cellW * cols ||
        localX > innerW + cellW * cols ||
        localY < -cellH * rows ||
        localY > innerH + cellH * rows;
      if (outside) return null;

      return { r: anchorR, c: anchorC };
    },
    [boardSize]
  );

  // Global pointer listeners while dragging
  useEffect(() => {
    if (!drag) return;
    const piece = tray.find((p) => p.uid === drag.pieceUid && !p.placed);
    if (!piece) {
      setDrag(null);
      return;
    }

    const handleMove = (e: PointerEvent) => {
      setDrag((prev) => (prev ? { ...prev, pointerX: e.clientX, pointerY: e.clientY } : null));
      const anchor = computeAnchorFromPointer(e.clientX, e.clientY, piece, drag.isTouch);
      setHoverAnchor(anchor);
    };

    const handleUp = (e: PointerEvent) => {
      const anchor = computeAnchorFromPointer(e.clientX, e.clientY, piece, drag.isTouch);
      if (anchor && canPlaceShape(board, piece.shape, anchor.r, anchor.c)) {
        commitPlace(piece, anchor.r, anchor.c);
      } else {
        setHoverAnchor(null);
      }
      setDrag(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [drag, tray, board, computeAnchorFromPointer, commitPlace]);

  const startDrag = (e: React.PointerEvent, piece: TrayPiece) => {
    if (phase !== 'PLAYING' || piece.placed) return;
    if (!fitMap.get(piece.uid)) {
      blockAudio.playInvalid();
      return;
    }
    e.preventDefault();
    blockAudio.playPickup();
    const isTouch = e.pointerType === 'touch';
    const rect = boardRef.current?.getBoundingClientRect();
    const cellSize = rect ? Math.min(46, Math.max(28, (rect.width - 16) / boardSize)) : 38;

    setSelectedUid(piece.uid);
    setDrag({
      pieceUid: piece.uid,
      pointerX: e.clientX,
      pointerY: e.clientY,
      cellSize,
      isTouch,
    });
    const anchor = computeAnchorFromPointer(e.clientX, e.clientY, piece, isTouch);
    setHoverAnchor(anchor);
  };

  const handleBoardCellClick = (r: number, c: number) => {
    if (phase !== 'PLAYING' || !selectedUid || drag) return;
    const piece = tray.find((p) => p.uid === selectedUid && !p.placed);
    if (!piece) return;
    const { rows, cols } = getShapeDimensions(piece.shape);
    const anchorR = Math.max(0, Math.min(boardSize - rows, r - Math.floor(rows / 2)));
    const anchorC = Math.max(0, Math.min(boardSize - cols, c - Math.floor(cols / 2)));
    if (canPlaceShape(board, piece.shape, r, c)) {
      commitPlace(piece, r, c);
    } else {
      commitPlace(piece, anchorR, anchorC);
    }
  };

  const handleBoardCellEnter = (r: number, c: number) => {
    if (drag || !selectedUid || phase !== 'PLAYING') return;
    const piece = tray.find((p) => p.uid === selectedUid && !p.placed);
    if (!piece) return;
    if (canPlaceShape(board, piece.shape, r, c)) {
      setHoverAnchor({ r, c });
    } else {
      const { rows, cols } = getShapeDimensions(piece.shape);
      setHoverAnchor({
        r: Math.max(0, Math.min(boardSize - rows, r - Math.floor(rows / 2))),
        c: Math.max(0, Math.min(boardSize - cols, c - Math.floor(cols / 2))),
      });
    }
  };

  // Drag overlay rendering
  const draggedPiece = drag ? tray.find((p) => p.uid === drag.pieceUid) : null;
  const draggedDims = draggedPiece ? getShapeDimensions(draggedPiece.shape) : null;

  return (
    <div className="w-full max-w-[540px] mx-auto flex flex-col gap-4 select-none">
      {/* Compact HUD Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-5">
          <div>
            <div className="text-[11px] font-medium text-slate-400">Pontos</div>
            <div className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums leading-none mt-0.5">
              {score.toLocaleString('pt-BR')}
            </div>
          </div>
          <div className="h-7 w-px bg-slate-800" aria-hidden="true" />
          <div>
            <div className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
              <Trophy className="w-3 h-3 text-amber-400" />
              <span>Recorde</span>
            </div>
            <div className="font-mono text-lg sm:text-xl font-semibold text-amber-300 tabular-nums leading-none mt-0.5">
              {bestScore.toLocaleString('pt-BR')}
            </div>
          </div>
          <div className="hidden sm:block h-7 w-px bg-slate-800" aria-hidden="true" />
          <div className="hidden sm:block">
            <div className="text-[11px] font-medium text-slate-400">Linhas</div>
            <div className="font-mono text-lg font-semibold text-cyan-300 tabular-nums leading-none mt-0.5">
              {linesCleared}
            </div>
          </div>
        </div>

        {/* Utility Controls */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-lg p-0.5">
            {([8, 10] as BoardSize[]).map((sz) => (
              <button
                key={sz}
                onClick={() => resetGame(sz)}
                className={`px-2 py-1 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  boardSize === sz
                    ? 'bg-sky-500 text-gray-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title={`Tabuleiro ${sz}×${sz}`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>

          <button
            onClick={() => setSoundEnabled((v) => !v)}
            className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
            title={soundEnabled ? 'Silenciar' : 'Ativar som'}
            aria-label={soundEnabled ? 'Silenciar som' : 'Ativar som'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          <button
            onClick={() => setShowHelp((v) => !v)}
            className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
            title="Como jogar"
            aria-label="Como jogar"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            onClick={() => resetGame(boardSize)}
            className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
            title="Novo jogo"
            aria-label="Reiniciar jogo"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline Quick Help */}
      {showHelp && (
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 px-4 py-3 text-xs text-slate-300 leading-relaxed flex items-start justify-between gap-4">
          <p>
            Arraste os blocos para o tabuleiro (ou clique em uma peça e depois na grade). Preencha uma linha ou coluna inteira para eliminá-la. Combos consecutivos multiplicam sua pontuação!
          </p>
          <button
            onClick={() => setShowHelp(false)}
            className="text-slate-400 hover:text-white font-semibold shrink-0 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Subtle Combo Line Indicator */}
      <div className="h-5 flex items-center justify-between text-xs text-slate-400 px-0.5">
        <span className="truncate">
          {combo > 1
            ? `Sequência ativa · Combo x${combo}`
            : selectedUid && !drag
              ? 'Clique em uma casa do tabuleiro para encaixar'
              : 'Arraste uma peça para a grade'}
        </span>
        <span className="font-mono text-[11px] tabular-nums sm:hidden">
          {linesCleared} linhas
        </span>
      </div>

      {/* Board Arena */}
      <div className="relative">
        <div
          ref={boardRef}
          onMouseLeave={() => {
            if (!drag) setHoverAnchor(null);
          }}
          className="relative w-full aspect-square rounded-2xl bg-[#070d1c] border border-slate-800/90 p-2 shadow-2xl"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${boardSize}, minmax(0, 1fr))`,
            gap: boardSize === 8 ? '5px' : '4px',
            touchAction: 'none',
          }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const key = `${r}-${c}`;
              const isClearing = clearingCells.has(key);
              const isPlaced = justPlacedCells.has(key);
              const isPreviewCell = preview.cells.has(key);
              const isWillClear = preview.clearRows.has(r) || preview.clearCols.has(c);

              const activePalette = activePiece ? BLOCK_PALETTES[activePiece.shape.colorKey] : null;
              const palette = cell ? BLOCK_PALETTES[cell] : null;

              let style: React.CSSProperties = {};
              let className = 'rounded-md transition-transform duration-150 relative';

              if (isClearing) {
                style = {
                  backgroundColor: '#e0f2fe',
                  transform: 'scale(0.25)',
                  opacity: 0,
                  transition: 'transform 220ms ease-out, opacity 220ms ease-out, background-color 120ms',
                };
              } else if (cell && palette) {
                style = {
                  ...getTileStyle(palette),
                  transform: isPlaced ? 'scale(1.06)' : isWillClear ? 'scale(0.95)' : 'scale(1)',
                  filter: isWillClear ? 'brightness(1.3)' : undefined,
                };
                if (isWillClear) {
                  style.boxShadow = `${style.boxShadow}, 0 0 12px ${palette.glow}`;
                }
              } else if (isPreviewCell && activePalette) {
                if (preview.valid) {
                  style = {
                    backgroundColor: activePalette.bg,
                    opacity: 0.42,
                    border: `1.5px solid ${activePalette.border}`,
                  };
                } else {
                  style = {
                    backgroundColor: 'rgba(244, 63, 94, 0.2)',
                    border: '1.5px solid rgba(244, 63, 94, 0.55)',
                  };
                }
              } else {
                style = {
                  backgroundColor: (r + c) % 2 === 0 ? '#0d172e' : '#0b1428',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.03)',
                };
              }

              return (
                <div
                  key={key}
                  style={style}
                  className={className}
                  onMouseEnter={() => handleBoardCellEnter(r, c)}
                  onClick={() => handleBoardCellClick(r, c)}
                />
              );
            })
          )}
        </div>

        {/* Floating Score / Combo Callout */}
        {floating && (
          <div
            key={floating.id}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-20"
          >
            <div className="px-4 py-2 rounded-xl bg-gray-950/85 border border-cyan-400/50 shadow-2xl text-center backdrop-blur-sm">
              <div className="font-mono font-extrabold text-2xl text-cyan-300 tabular-nums">
                {floating.text}
              </div>
              {floating.subtext && (
                <div className="text-xs font-semibold text-amber-300 mt-0.5">{floating.subtext}</div>
              )}
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 z-30 rounded-2xl bg-gray-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center border border-slate-700/80">
            <h3 className="font-display font-bold text-2xl text-white">Fim de jogo</h3>
            <p className="text-sm text-slate-400 mt-1">Não há mais espaço para as peças disponíveis.</p>

            <div className="grid grid-cols-3 gap-5 my-6 w-full max-w-xs border-y border-slate-800 py-4">
              <div>
                <div className="text-[11px] text-slate-400">Pontos</div>
                <div className="font-mono font-bold text-xl text-white tabular-nums mt-0.5">
                  {score.toLocaleString('pt-BR')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Linhas</div>
                <div className="font-mono font-bold text-xl text-cyan-300 tabular-nums mt-0.5">
                  {linesCleared}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Max Combo</div>
                <div className="font-mono font-bold text-xl text-amber-300 tabular-nums mt-0.5">
                  {maxCombo > 0 ? `x${maxCombo}` : '-'}
                </div>
              </div>
            </div>

            <button
              onClick={() => resetGame(boardSize)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-sky-500 hover:bg-sky-400 text-gray-950 font-display font-bold text-sm rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Jogar Novamente</span>
            </button>
          </div>
        )}
      </div>

      {/* 3-Piece Tray */}
      <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[#070d1c] border border-slate-800/90 p-3 min-h-[116px]">
        {tray.map((piece) => {
          const { rows, cols } = getShapeDimensions(piece.shape);
          const cellSet = new Set(piece.shape.cells.map(([r, c]) => `${r}-${c}`));
          const palette = BLOCK_PALETTES[piece.shape.colorKey];
          const canFit = fitMap.get(piece.uid) ?? true;
          const isDraggingThis = drag?.pieceUid === piece.uid;
          const isSelected = selectedUid === piece.uid && !drag;
          const miniSize = Math.max(rows, cols) >= 5 ? 14 : Math.max(rows, cols) === 4 ? 17 : 21;

          return (
            <div
              key={piece.uid}
              onPointerDown={(e) => startDrag(e, piece)}
              className={`flex items-center justify-center rounded-xl min-h-[90px] transition-all touch-none ${
                piece.placed
                  ? 'opacity-0 pointer-events-none'
                  : !canFit
                    ? 'opacity-30 cursor-not-allowed bg-slate-900/40'
                    : isSelected
                      ? 'bg-sky-950/50 border border-sky-400/70 cursor-grab active:cursor-grabbing'
                      : 'bg-slate-900/40 border border-transparent hover:border-slate-700 hover:bg-slate-900/80 cursor-grab active:cursor-grabbing'
              }`}
              style={{
                opacity: piece.placed ? 0 : isDraggingThis ? 0.25 : !canFit ? 0.3 : 1,
              }}
              aria-label={`Peça ${piece.shape.name}${canFit ? '' : ' (sem espaço)'}`}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${cols}, ${miniSize}px)`,
                  gridTemplateRows: `repeat(${rows}, ${miniSize}px)`,
                  gap: '3px',
                }}
              >
                {Array.from({ length: rows }).map((_, r) =>
                  Array.from({ length: cols }).map((__, c) => {
                    const filled = cellSet.has(`${r}-${c}`);
                    return (
                      <div
                        key={`${r}-${c}`}
                        className="rounded-[4px]"
                        style={filled ? getTileStyle(palette) : undefined}
                      />
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Drag Piece Preview */}
      {drag && draggedPiece && draggedDims && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{
            left: drag.pointerX,
            top: drag.pointerY - (drag.isTouch ? drag.cellSize * Math.max(1.6, draggedDims.rows * 0.85) : 0),
            transform: 'translate(-50%, -50%) scale(1.02)',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${draggedDims.cols}, ${drag.cellSize - 3}px)`,
              gridTemplateRows: `repeat(${draggedDims.rows}, ${drag.cellSize - 3}px)`,
              gap: '4px',
              filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.55))',
            }}
          >
            {Array.from({ length: draggedDims.rows }).map((_, r) =>
              Array.from({ length: draggedDims.cols }).map((__, c) => {
                const filled = draggedPiece.shape.cells.some(([pr, pc]) => pr === r && pc === c);
                return (
                  <div
                    key={`${r}-${c}`}
                    className="rounded-md"
                    style={filled ? getTileStyle(BLOCK_PALETTES[draggedPiece.shape.colorKey]) : undefined}
                  />
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
