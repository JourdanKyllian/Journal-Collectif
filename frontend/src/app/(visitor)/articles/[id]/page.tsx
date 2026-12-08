"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Share2,
  Calendar,
  BookOpen,
  PenTool,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";

import { fetchApi, resolveImageUrl } from "@/lib/api";
import { useJournal } from "@/context/JournalContext";
import ErrorState from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";

interface ArticleDetail {
  id: number;
  titre: string;
  contenu: string;
  image_couverture?: string | null;
  source_link?: string | null;
  published_at?: string | null;
  created_at?: string;
  categorie?: {
    id: number;
    libelle: string;
    icon?: string;
  };
  credits?: {
    role: string;
    name: string;
    anonymous?: boolean;
  }[];
}

export default function ArticleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { currentJournal } = useJournal();

  const articleId = params?.id ? Number(params.id) : NaN;
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(isNaN(articleId));
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const loadFromCache = useCallback((): ArticleDetail | null => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(`jc_web_articles_cache_${currentJournal.slug}`);
      if (!raw) return null;
      const list = JSON.parse(raw) as {
        id: number;
        title: string;
        contenu: string;
        imageUrl?: string | null;
        date?: string;
        categorie?: string;
        categorieIcon?: string;
      }[];
      const found = list.find((a) => a.id === articleId);
      if (!found) return null;
      return {
        id: found.id,
        titre: found.title,
        contenu: found.contenu,
        image_couverture: found.imageUrl,
        published_at: found.date,
        categorie: {
          id: 1,
          libelle: found.categorie || "Actualités",
          icon: found.categorieIcon,
        },
      };
    } catch {
      return null;
    }
  }, [articleId, currentJournal.slug]);

  useEffect(() => {
    if (isNaN(articleId)) return;
    let active = true;
    (async () => {
      try {
        const data = await fetchApi<ArticleDetail>(`/v1/article/${articleId}`);
        if (!active) return;
        setArticle(data);
        setHasError(false);
      } catch {
        if (!active) return;
        const cached = loadFromCache();
        if (cached) {
          setArticle(cached);
          setHasError(false);
        } else {
          setHasError(true);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [articleId, loadFromCache]);

  const handleRetry = useCallback(async () => {
    if (isNaN(articleId)) return;
    if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    setRetryFailed(false);
    setIsRetrying(true);
    try {
      const data = await fetchApi<ArticleDetail>(`/v1/article/${articleId}`);
      setArticle(data);
      setHasError(false);
    } catch {
      const cached = loadFromCache();
      if (cached) {
        setArticle(cached);
        setHasError(false);
      } else {
        setHasError(true);
        setRetryFailed(true);
        retryTimerRef.current = setTimeout(() => setRetryFailed(false), 2500);
      }
    } finally {
      setIsRetrying(false);
    }
  }, [articleId, loadFromCache]);

  const handleShare = async () => {
    if (!article) return;
    if (navigator.share) {
      await navigator.share({
        title: article.titre,
        url: window.location.href,
      }).catch(() => {});
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-80 w-full rounded-3xl bg-champagne/20" />
        <Skeleton className="h-10 w-2/3 rounded-xl bg-champagne/20" />
        <Skeleton className="h-40 w-full rounded-2xl bg-champagne/20" />
      </div>
    );
  }

  if (hasError || !article) {
    return (
      <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 py-16 space-y-6 text-center">
        <ErrorState
          title="Article introuvable"
          message="Cet article n'existe pas, a été supprimé ou vous ne disposez pas des droits pour le consulter."
          onRetry={handleRetry}
          isRetrying={isRetrying}
          retryFailed={retryFailed}
        />
        <button
          type="button"
          onClick={() => router.push("/")}
          className="px-6 py-3 rounded-xl bg-vert text-blanc font-bold text-sm hover:opacity-90 cursor-pointer"
        >
          Retourner au journal
        </button>
      </div>
    );
  }

  const wordCount = article.contenu
    ? article.contenu.replace(/<[^>]*>/g, "").split(/\s+/).length
    : 50;
  const readMinutes = Math.max(1, Math.ceil(wordCount / 180));
  const rawDate = article.published_at || article.created_at;
  const formattedDate =
    rawDate && !isNaN(Date.parse(rawDate))
      ? new Date(rawDate).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : rawDate || "Récent";

  const credits =
    article.credits && article.credits.length > 0
      ? article.credits
      : [{ role: "Auteur", name: "Équipe Rédaction", anonymous: false }];

  return (
    <article className="flex-1 bg-blanc dark:bg-[#0D1117] transition-colors pb-16">
      {/* HERO HEADER */}
      <div className="relative h-80 sm:h-105 bg-vert overflow-hidden">
        {resolveImageUrl(article.image_couverture) && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={resolveImageUrl(article.image_couverture)!}
            alt={article.titre}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-[#0B1C10]/65" />

        <div className="relative z-10 max-w-4xl mx-auto h-full px-4 sm:px-6 py-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Retour"
              className="w-10 h-10 rounded-full bg-noir/60 border border-white/20 text-blanc flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Partager"
              className="w-10 h-10 rounded-full bg-noir/60 border border-white/20 text-blanc flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
            >
              <Share2 size={17} />
            </button>
          </div>

          <div>
            <span className="inline-block bg-or text-noir font-poppins font-bold text-xs px-3.5 py-1 rounded-full mb-3">
              {article.categorie?.icon ? `${article.categorie.icon} ` : ""}
              {article.categorie?.libelle || "Vie Locale"}
            </span>
            <h1 className="font-poppins font-black text-2xl sm:text-4xl text-blanc leading-tight">
              {article.titre}
            </h1>
          </div>
        </div>
      </div>

      {/* BARRE MÉTADONNÉES */}
      <div className="bg-vert text-blanc border-t border-or/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
          <span className="inline-flex items-center gap-2">
            <Calendar size={14} className="text-or" /> Publié le {formattedDate}
          </span>
          <span className="inline-flex items-center gap-2">
            <BookOpen size={14} className="text-or" /> Lecture : {readMinutes} min
          </span>
        </div>
      </div>

      {/* CORPS DE L'ARTICLE */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        <div
          className="prose prose-lg dark:prose-invert max-w-none font-montserrat text-noir dark:text-[#F0F6FC] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: article.contenu }}
        />

        {article.source_link && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-surface dark:bg-[#161B22] border border-champagne/25 dark:border-white/10 text-xs font-semibold text-vert dark:text-[#E5C048]">
            <ExternalLink size={15} className="shrink-0" />
            <a
              href={article.source_link}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate hover:underline"
            >
              Source : {article.source_link}
            </a>
          </div>
        )}

        {/* CRÉDITS ÉDITORIAUX */}
        <section className="bg-surface dark:bg-[#161B22] border border-champagne/30 dark:border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <PenTool size={18} className="text-or" />
            <h2 className="font-poppins font-bold text-base text-noir dark:text-[#F0F6FC]">
              Traçabilité &amp; Équipe Éditoriale
            </h2>
          </div>
          <p className="text-xs text-champagne dark:text-[#8B949E]">
            Cet article a été vérifié et modéré par la rédaction locale.
          </p>
          <div className="divide-y divide-champagne/20 dark:divide-white/10">
            {credits.map((credit, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-champagne dark:text-[#8B949E]">
                  {credit.role}
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-noir dark:text-[#F0F6FC]">
                  {credit.anonymous && <ShieldCheck size={14} className="text-or" />}
                  {credit.name}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}
