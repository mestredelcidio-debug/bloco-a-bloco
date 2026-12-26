import React from 'react';
import { BlockPuzzleGame } from './components/player/builtins/BlockPuzzleGame.js';

export default function App() {
  return (
    <main className="min-h-screen w-full bg-gray-950 text-slate-100">
      <BlockPuzzleGame />
    </main>
  );
}
