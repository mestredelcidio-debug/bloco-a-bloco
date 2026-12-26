import { DecixGame } from '../../src/types/game.js';

export const INITIAL_GAMES: DecixGame[] = [
  {
    id: 'decix-blocos-logicos',
    slug: 'blocos-logicos',
    title: 'Blocos Lógicos',
    description: 'Encaixe peças na grade para completar linhas e colunas inteiras, crie sequências de combos e bata seu recorde nos modos 8×8 e 10×10.',
    thumbnail: '/assets/images/decix_math_matrix_1791322387777.jpg',
    gameUrl: 'builtin:blocks',
    category: 'Raciocínio',
    categorySlug: 'raciocinio',
    tags: ['blocos', 'quebra-cabeca', 'raciocinio', 'logica', 'estrategia'],
    width: 600,
    height: 760,
    orientation: 'any',
    publisher: 'DECIX GAMES',
    releaseDate: '2026-12-25',
    isNew: true,
    isFeatured: true,
    popularity: 99,
    rating: 4.9,
    playCount: 0,
    provider: 'DECIX',
    embedType: 'internal',
    monetization: {
      hasAds: true,
      bannerSupported: true,
      interstitialSupported: true,
      rewardedSupported: true,
      provider: 'DECIX'
    },
    instructions: 'Arraste as peças da bandeja para o tabuleiro (ou clique na peça e depois em uma casa da grade). Linhas e colunas completas são eliminadas automaticamente.',
    controls: ['Arrastar e soltar (mouse ou toque)', 'Clique para selecionar e posicionar']
  }
];
