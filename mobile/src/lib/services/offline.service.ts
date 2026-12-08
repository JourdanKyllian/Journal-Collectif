import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { MobileArticle } from '@/lib/mock-data';

const FAVORITES_KEY_PREFIX = 'jc_favorite_article_ids';
const CACHE_PREFIX = 'jc_offline_articles_';

// Cache mémoire rapide scopé par utilisateur
const memoryFavoritesByUser: Record<string, number[]> = {};
const memoryArticlesCache: Record<string, MobileArticle[]> = {};

function getFavoritesKey(userId?: number | string): string {
  return userId !== undefined && userId !== null
    ? `${FAVORITES_KEY_PREFIX}_${userId}`
    : FAVORITES_KEY_PREFIX;
}

export const OfflineService = {
  /**
   * Récupère la liste des IDs d'articles favoris sauvegardés hors-ligne pour un utilisateur
   */
  async getFavoriteIds(userId?: number | string): Promise<number[]> {
    const key = getFavoritesKey(userId);
    if (memoryFavoritesByUser[key] !== undefined) return memoryFavoritesByUser[key];
    try {
      if (Platform.OS === 'web') return [];
      const raw = await SecureStore.getItemAsync(key);
      if (!raw) {
        memoryFavoritesByUser[key] = [];
        return [];
      }
      memoryFavoritesByUser[key] = JSON.parse(raw) as number[];
      return memoryFavoritesByUser[key];
    } catch {
      return [];
    }
  },

  /**
   * Vérifie si un article est mis en favori hors-ligne
   */
  async isFavorite(articleId: number, userId?: number | string): Promise<boolean> {
    const favs = await this.getFavoriteIds(userId);
    return favs.includes(articleId);
  },

  /**
   * Ajoute ou retire un article des favoris hors-ligne
   */
  async toggleFavorite(articleId: number, userId?: number | string): Promise<boolean> {
    const key = getFavoritesKey(userId);
    const favs = await this.getFavoriteIds(userId);
    const isFav = favs.includes(articleId);
    const updated = isFav ? favs.filter((id) => id !== articleId) : [...favs, articleId];
    memoryFavoritesByUser[key] = updated;

    if (Platform.OS !== 'web') {
      try {
        await SecureStore.setItemAsync(key, JSON.stringify(updated));
      } catch {
        // En cas d'erreur de stockage, le cache mémoire conserve l'état
      }
    }
    return !isFav;
  },

  /**
   * Sauvegarde les articles récents en cache local pour consultation hors-ligne
   */
  async saveCachedArticles(citySlug: string, articles: MobileArticle[]): Promise<void> {
    if (!articles || articles.length === 0) return;
    memoryArticlesCache[citySlug] = articles;

    if (Platform.OS !== 'web') {
      try {
        // Sauvegarde d'un extrait de 15 articles max pour optimiser le stockage
        const trimmed = articles.slice(0, 15);
        await SecureStore.setItemAsync(
          `${CACHE_PREFIX}${citySlug}`,
          JSON.stringify(trimmed)
        );
      } catch {
        // Sécurité silencieuse si quota dépassé
      }
    }
  },

  /**
   * Récupère les articles en cache local lorsque le réseau est indisponible
   */
  async getCachedArticles(citySlug: string): Promise<MobileArticle[] | null> {
    if (memoryArticlesCache[citySlug] && memoryArticlesCache[citySlug].length > 0) {
      return memoryArticlesCache[citySlug];
    }

    if (Platform.OS !== 'web') {
      try {
        const raw = await SecureStore.getItemAsync(`${CACHE_PREFIX}${citySlug}`);
        if (raw) {
          const list = JSON.parse(raw) as MobileArticle[];
          memoryArticlesCache[citySlug] = list;
          return list;
        }
      } catch {
        return null;
      }
    }
    return null;
  },
};
