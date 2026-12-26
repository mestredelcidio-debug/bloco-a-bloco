import React, { useState, useEffect } from 'react';
import { DecixGame } from '../types/game.js';
import { api } from '../services/api.js';
import { BlockPuzzleGame } from '../components/player/builtins/BlockPuzzleGame.js';
import { useSeo } from '../hooks/useSeo.js';

interface HomePageProps {
  onPlayGame: (game: DecixGame) => void;
  onNavigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [heroGame, setHeroGame] = useState<DecixGame | null>(null);

  useSeo({
    title: 'DECIX GAMES – Blocos Lógicos',
    description: 'Encaixe peças na grade para completar linhas e colunas, crie combos e bata seu recorde nos modos 8×8 e 10×10.',
    url: window.location.origin
  });

  useEffect(() => {
    async function loadHomeData() {
      try {
        const feat = await api.getFeaturedGames(1);
        setHeroGame(feat[0] || null);
      } catch (err) {
        console.error('Erro ao carregar jogo:', err);
      }
    }
    loadHomeData();
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight text-balance">
          {heroGame?.title || 'Blocos Lógicos'}
        </h1>
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <span>Raciocínio</span>
          <span aria-hidden="true">·</span>
          <span>Modos 8×8 e 10×10</span>
          {heroGame && (
            <>
              <span aria-hidden="true">·</span>
              <button
                onClick={() => onNavigate(`/jogos/${heroGame.slug}`)}
                className="text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                Tela cheia
              </button>
            </>
          )}
        </div>
      </div>

      <section className="rounded-3xl border border-slate-800/80 bg-[#0a1122] p-4 sm:p-6 shadow-2xl">
        <BlockPuzzleGame
          onGameComplete={() => {
            if (heroGame) api.recordPlay(heroGame.id);
          }}
        />
      </section>
    </div>
  );
};
