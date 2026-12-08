"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Calendar,
  BookOpen,
  Bookmark,
  Newspaper,
  BookmarkCheck,
  PenTool,
  ArrowRight,
} from "lucide-react";

import ArticleCard from "@/components/features/ArticleCard";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import DataCountBadge from "@/components/common/DataCountBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchApi, resolveImageUrl } from "@/lib/api";
import { PaginatedResponse } from "@/lib/types";
import {
  getCategoryUI,
  getGradientClassByIndex,
  calculateReadTime,
  formatDateToFrench,
} from "@/lib/formatters";
import { useAuth } from "@/context/AuthContext";
import { useJournal } from "@/context/JournalContext";
import AuthModal from "@/components/features/AuthModal";

interface BackendArticle {
  id: number;
  titre: string;
  contenu: string;
  image_couverture?: string | null;
  published_at?: string | null;
  created_at?: string;
  categorie?: { id?: number; libelle: string; icon?: string };
}

interface BackendCategorie {
  id: number;
  libelle: string;
  icon?: string;
}

interface ArticlePreview {
  id: number;
  title: string;
  excerpt: string;
  contenu: string;
  categorie: string;
  categorieIcon?: string;
  date: string;
  readTime: string;
  gradientClass: string;
  imageUrl?: string | null;
}

function getCacheKey(slug: string) {
  return `jc_web_articles_cache_${slug}`;
}

function getFavoritesKey(userId: number) {
  return `jc_web_favorites_${userId}`;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>?/gm, " ").replace(/\s+/g, " ").trim();
}

export default function HomePage() {
  const { user, isLoggedIn, refreshUser } = useAuth();
  const { currentJournal } = useJournal();

  const [articles, setArticles] = useState<ArticlePreview[]>([]);
  const [categories, setCategories] = useState<BackendCategorie[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("Tous");
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [isAuthPromptOpen, setIsAuthPromptOpen] = useState(false);

  const mapArticles = useCallback((rows: BackendArticle[]): ArticlePreview[] => {
    return rows.map((art, index) => {
      const catLabel = art.categorie?.libelle || "Vie Locale";
      const plain = stripHtml(art.contenu || "");
      return {
        id: art.id,
        title: art.titre,
        excerpt: plain.length > 140 ? `${plain.slice(0, 137)}...` : plain,
        contenu: art.contenu,
        categorie: catLabel,
        categorieIcon: art.categorie?.icon,
        date: formatDateToFrench(art.published_at || art.created_at || new Date().toISOString()),
        readTime: calculateReadTime(art.contenu || ""),
        gradientClass: getGradientClassByIndex(index),
        imageUrl: art.image_couverture,
      };
    });
  }, []);

  const loadFeed = useCallback(
    async (manualRetry = false) => {
      if (manualRetry) {
        setIsRetrying(true);
        setRetryFailed(false);
      } else {
        setIsLoading(true);
      }

      try {
        const [articlesRes, categoriesRes] = await Promise.all([
          fetchApi<PaginatedResponse<BackendArticle>>("/v1/article/published?limit=20"),
          fetchApi<BackendCategorie[]>("/v1/categorie").catch(() => []),
        ]);

        const mapped = mapArticles(articlesRes.data || []);
        setArticles(mapped);
        setCategories(Array.isArray(categoriesRes) ? categoriesRes : []);
        setIsOffline(false);
        setIsError(false);

        if (typeof window !== "undefined") {
          localStorage.setItem(getCacheKey(currentJournal.slug), JSON.stringify(mapped));
        }
      } catch {
        if (typeof window !== "undefined") {
          const cachedRaw = localStorage.getItem(getCacheKey(currentJournal.slug));
          if (cachedRaw) {
            try {
              const parsed = JSON.parse(cachedRaw) as ArticlePreview[];
              if (parsed.length > 0) {
                setArticles(parsed);
                setIsOffline(true);
                setIsError(false);
                return;
              }
            } catch {
              // ignore corrupt cache
            }
          }
        }
        setArticles([]);
        setIsError(true);
        if (manualRetry) {
          setRetryFailed(true);
          setTimeout(() => setRetryFailed(false), 2500);
        }
      } finally {
        setIsLoading(false);
        setIsRetrying(false);
      }
    },
    [currentJournal.slug, mapArticles]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [articlesRes, categoriesRes] = await Promise.all([
          fetchApi<PaginatedResponse<BackendArticle>>("/v1/article/published?limit=20"),
          fetchApi<BackendCategorie[]>("/v1/categorie").catch(() => []),
        ]);
        if (!active) return;

        const mapped = mapArticles(articlesRes.data || []);
        setArticles(mapped);
        setCategories(Array.isArray(categoriesRes) ? categoriesRes : []);
        setIsOffline(false);
        setIsError(false);

        if (typeof window !== "undefined") {
          localStorage.setItem(getCacheKey(currentJournal.slug), JSON.stringify(mapped));
        }
      } catch {
        if (!active) return;
        if (typeof window !== "undefined") {
          const cachedRaw = localStorage.getItem(getCacheKey(currentJournal.slug));
          if (cachedRaw) {
            try {
              const parsed = JSON.parse(cachedRaw) as ArticlePreview[];
              if (parsed.length > 0) {
                setArticles(parsed);
                setIsOffline(true);
                setIsError(false);
                return;
              }
            } catch {
              // ignore corrupt cache
            }
          }
        }
        setArticles([]);
        setIsError(true);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [currentJournal.slug, mapArticles]);

  // Favoris réservés aux comptes connectés et isolés par userId
  useEffect(() => {
    if (!isLoggedIn || !user?.id || typeof window === "undefined") {
      return;
    }
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(getFavoritesKey(user.id));
        setFavoriteIds(raw ? (JSON.parse(raw) as number[]) : []);
      } catch {
        setFavoriteIds([]);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [isLoggedIn, user?.id]);

  const activeFavoriteIds = useMemo(
    () => (isLoggedIn && user?.id ? favoriteIds : []),
    [isLoggedIn, user?.id, favoriteIds]
  );

  const effectiveCategory =
    !isLoggedIn && selectedCategory === "Favoris" ? "Tous" : selectedCategory;

  const handleToggleFavorite = (articleId: number) => {
    if (!isLoggedIn || !user?.id) {
      setIsAuthPromptOpen(true);
      return;
    }
    setFavoriteIds((prev) => {
      const next = prev.includes(articleId)
        ? prev.filter((id) => id !== articleId)
        : [...prev, articleId];
      if (typeof window !== "undefined") {
        localStorage.setItem(getFavoritesKey(user.id), JSON.stringify(next));
      }
      return next;
    });
  };

  const displayedArticles = useMemo(() => {
    if (effectiveCategory === "Favoris") {
      return articles.filter((a) => activeFavoriteIds.includes(a.id));
    }
    if (effectiveCategory === "Tous") {
      return articles;
    }
    return articles.filter((a) => a.categorie === effectiveCategory);
  }, [articles, effectiveCategory, activeFavoriteIds]);

  const heroArticle = displayedArticles[0] ?? null;
  const gridArticles = displayedArticles.slice(1);

  return (
    <div className="flex-1 bg-blanc dark:bg-[#0D1117] transition-colors">
      {/* BARRE DE CATÉGORIES STICKY */}
      <div className="sticky top-17.5 z-30 bg-blanc/85 dark:bg-[#0D1117]/85 backdrop-blur-md border-b border-champagne/20 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {isLoggedIn && (
            <button
              type="button"
              onClick={() => setSelectedCategory("Favoris")}
              aria-pressed={effectiveCategory === "Favoris"}
              className={`shrink-0 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                effectiveCategory === "Favoris"
                  ? "bg-vert text-blanc border-vert shadow-sm"
                  : "bg-surface dark:bg-[#161B22] text-noir dark:text-[#F0F6FC] border-champagne/25 dark:border-white/15 hover:border-or"
              }`}
            >
              ⭐ Favoris
            </button>
          )}

          <button
            type="button"
            onClick={() => setSelectedCategory("Tous")}
            aria-pressed={effectiveCategory === "Tous"}
            className={`shrink-0 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
              effectiveCategory === "Tous"
                ? "bg-vert text-blanc border-vert shadow-sm"
                : "bg-surface dark:bg-[#161B22] text-noir dark:text-[#F0F6FC] border-champagne/25 dark:border-white/15 hover:border-or"
            }`}
          >
            ✨ Tous
          </button>

          {categories.map((cat) => {
            const isActive = effectiveCategory === cat.libelle;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.libelle)}
                aria-pressed={isActive}
                className={`shrink-0 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                  isActive
                    ? "bg-vert text-blanc border-vert shadow-sm"
                    : "bg-surface dark:bg-[#161B22] text-noir dark:text-[#F0F6FC] border-champagne/25 dark:border-white/15 hover:border-or"
                }`}
              >
                {cat.icon ? `${cat.icon} ` : ""}
                {cat.libelle}
              </button>
            );
          })}
        </div>
      </div>

      {/* CONTENU PRINCIPAL */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {isLoading ? (
          <div className="space-y-8">
            <Skeleton className="h-80 w-full rounded-3xl bg-champagne/20" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-72 rounded-2xl bg-champagne/20" />
              ))}
            </div>
          </div>
        ) : isError ? (
          <ErrorState
            title="Impossible de joindre le serveur"
            message="Vérifiez votre connexion internet ou assurez-vous que l'API backend est démarrée."
            onRetry={() => loadFeed(true)}
            isRetrying={isRetrying}
            retryFailed={retryFailed}
          />
        ) : displayedArticles.length === 0 ? (
          effectiveCategory === "Favoris" ? (
            <EmptyState
              icon={BookmarkCheck}
              title="Aucun favori enregistré"
              description="Cliquez sur l'icône marque-page d'un article pour le sauvegarder et le retrouver ici."
              actionLabel="Explorer les actualités"
              onAction={() => setSelectedCategory("Tous")}
            />
          ) : (
            <EmptyState
              icon={Newspaper}
              title="Aucun article dans cette rubrique"
              description={`Aucune actualité publiée pour ${currentJournal.shortName} sous la catégorie sélectionnée.`}
              actionLabel="Voir toutes les actualités"
              onAction={() => setSelectedCategory("Tous")}
            />
          )
        ) : (
          <>
            {/* HERO CARD CINÉMATIQUE (À LA UNE) */}
            {heroArticle && (
              <section aria-label="Article à la une" className="relative rounded-3xl overflow-hidden bg-vert shadow-2xl min-h-80 sm:min-h-96 flex items-end">
                {resolveImageUrl(heroArticle.imageUrl) ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={resolveImageUrl(heroArticle.imageUrl)!}
                    alt={heroArticle.title}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : null}
                <div className="absolute inset-0 bg-linear-to-t from-[#0B1C10] via-[#0B1C10]/60 to-transparent" />

                <button
                  type="button"
                  onClick={() => handleToggleFavorite(heroArticle.id)}
                  aria-label={
                    activeFavoriteIds.includes(heroArticle.id)
                      ? "Retirer des favoris"
                      : "Ajouter aux favoris"
                  }
                  className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-vert/75 backdrop-blur-sm border border-white/25 flex items-center justify-center text-blanc hover:scale-105 transition-transform cursor-pointer"
                >
                  <Bookmark
                    size={18}
                    className={
                      activeFavoriteIds.includes(heroArticle.id)
                        ? "text-or fill-or"
                        : "text-blanc"
                    }
                  />
                </button>

                <Link
                  href={`/articles/${heroArticle.id}`}
                  className="relative z-10 w-full p-6 sm:p-10 text-blanc group"
                >
                  <span className="inline-block bg-or text-noir font-poppins font-bold text-xs px-3.5 py-1 rounded-full mb-3">
                    {heroArticle.categorieIcon ? `${heroArticle.categorieIcon} ` : ""}
                    {heroArticle.categorie}
                  </span>
                  <h1 className="font-poppins font-black text-2xl sm:text-4xl leading-tight mb-3 max-w-3xl group-hover:text-or transition-colors">
                    {heroArticle.title}
                  </h1>
                  <p className="text-sm sm:text-base text-blanc/80 max-w-2xl line-clamp-2 mb-4">
                    {heroArticle.excerpt}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-blanc/75 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={14} /> {heroArticle.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen size={14} /> {heroArticle.readTime} de lecture
                    </span>
                  </div>
                </Link>
              </section>
            )}

            {/* EN-TÊTE DE LISTE + DATACOUNTBADGE */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-poppins font-bold text-xl sm:text-2xl text-noir dark:text-[#F0F6FC]">
                  {effectiveCategory === "Favoris" ? "Vos favoris enregistrés" : "Actualités"}
                </h2>
                <p className="text-xs sm:text-sm text-champagne dark:text-[#8B949E]">
                  {effectiveCategory === "Favoris"
                    ? "Vos articles sauvegardés sur votre compte"
                    : `Édition locale : ${currentJournal.nomJournal} (${currentJournal.shortName})`}
                </p>
              </div>
              <DataCountBadge
                total={displayedArticles.length}
                labelSingular="article"
                labelPlural="articles"
                isOffline={isOffline}
              />
            </div>

            {/* GRILLE RESPONSIVE DES ARTICLES */}
            {gridArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {gridArticles.map((art) => {
                  const catUI = getCategoryUI(art.categorie);
                  return (
                    <ArticleCard
                      key={art.id}
                      title={art.title}
                      excerpt={art.excerpt}
                      categorie={art.categorie}
                      date={art.date}
                      readTime={art.readTime}
                      icon={catUI.icon}
                      gradientClass={art.gradientClass}
                      href={`/articles/${art.id}`}
                      imageUrl={art.imageUrl}
                      isFavorite={activeFavoriteIds.includes(art.id)}
                      onToggleFavorite={() => handleToggleFavorite(art.id)}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* APPEL À CONTRIBUTION CITOYENNE */}
        <section className="bg-vert rounded-3xl p-6 sm:p-10 text-blanc flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-or/30">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-or text-xs font-bold uppercase tracking-wider">
              <PenTool size={15} /> Journalisme Participatif
            </div>
            <h2 className="font-poppins font-black text-xl sm:text-2xl">
              Une information locale à partager à {currentJournal.shortName} ?
            </h2>
            <p className="text-sm text-blanc/80">
              Proposez un article citoyen ou utilisez notre assistant local de clarté syntaxique.
              Chaque contribution est relue par la rédaction avant publication.
            </p>
          </div>
          <Link
            href="/submit"
            className="shrink-0 inline-flex items-center gap-2 bg-or text-noir font-poppins font-bold text-sm px-6 py-3.5 rounded-xl hover:opacity-90 transition-opacity"
          >
            Proposer un article <ArrowRight size={16} />
          </Link>
        </section>
      </div>

      <AuthModal
        isOpen={isAuthPromptOpen}
        onClose={() => setIsAuthPromptOpen(false)}
        onLoginSuccess={() => refreshUser()}
      />
    </div>
  );
}
