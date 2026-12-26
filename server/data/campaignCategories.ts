import { StrategicCategoryConfig } from '../../src/types/game.js';

/**
 * DECIX GAMES – Configuração Centralizada de Categorias Estratégicas para Divulgação / Aquisição
 * 
 * Permite que o portal mantenha centenas de categorias no catálogo geral,
 * mas concentre os banners, campanhas de marketing e vitrines da Home
 * nas categorias prioritárias de atração de usuários.
 */
export const INITIAL_STRATEGIC_CATEGORIES: StrategicCategoryConfig[] = [
  {
    slug: 'raciocinio',
    categoryName: 'Raciocínio & Blocos',
    campaignTitle: 'Blocos Lógicos',
    tagline: 'Encaixe peças na grade e complete linhas e colunas para fazer combos',
    badgeText: 'Foco Principal',
    description: 'Desafio de encaixe de blocos nos modos 8×8 e 10×10.',
    priority: 1,
    active: true,
    accentColor: '#06b6d4'
  }
];
