import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Share,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  Share2,
  Calendar,
  BookOpen,
  PenTool,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react-native';

import { COLORS, FONTS } from '@/theme/tokens';
import { apiClient, resolveImageUrl } from '@/lib/api';
import { MOCK_ARTICLES } from '@/lib/mock-data';
import { useTheme } from '@/context/ThemeContext';
import { useCity } from '@/context/CityContext';
import { OfflineService } from '@/lib/services/offline.service';
import SimpleMarkdownRenderer from '@/components/admin/SimpleMarkdownRenderer';
import ErrorState from '@/components/common/ErrorState';

interface ArticleDetail {
  id: number;
  titre: string;
  contenu: string;
  image_couverture?: string | null;
  source_link?: string | null;
  statut?: string;
  published_at?: string | null;
  created_at?: string;
  readTime?: string;
  categorie: {
    id: number;
    libelle: string;
    icon?: string;
  };
  credits: {
    role: string;
    name: string;
    anonymous?: boolean;
  }[];
}

export default function ArticleDetailScreen() {
  const { theme } = useTheme();
  const { currentCity } = useCity();
  const { id } = useLocalSearchParams<{ id: string }>();
  const articleId = id ? Number(id) : NaN;

  const [article, setArticle] = useState<ArticleDetail | null>(() => {
    // Si l'identifiant correspond directement à un article de démo mocké
    const mock = MOCK_ARTICLES.find((a) => a.id === articleId);
    return mock || null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(!article && !isNaN(articleId));
  const [hasError, setHasError] = useState<boolean>(isNaN(articleId));
  const [isRetrying, setIsRetrying] = useState<boolean>(false);
  const [retryFailed, setRetryFailed] = useState<boolean>(false);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  const handleRetry = useCallback(async () => {
    if (isNaN(articleId)) return;

    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
    }
    setRetryFailed(false);
    setIsRetrying(true);

    try {
      const fetched = await apiClient<ArticleDetail>(`/article/${articleId}`);
      if (!isMountedRef.current) return;

      const wordCount = fetched.contenu ? fetched.contenu.replace(/<[^>]*>/g, '').split(/\s+/).length : 50;
      const minutes = Math.max(1, Math.ceil(wordCount / 180));

      setArticle({
        ...fetched,
        readTime: `${minutes} min`,
        categorie: {
          id: fetched.categorie?.id ?? 1,
          libelle: fetched.categorie?.libelle ?? 'Vie Locale',
          icon: fetched.categorie?.icon ?? '🗞️',
        },
        credits:
          fetched.credits && fetched.credits.length > 0
            ? fetched.credits
            : [{ role: 'Auteur', name: 'Équipe Rédaction', anonymous: false }],
      });
      setHasError(false);
      setRetryFailed(false);
    } catch {
      if (!isMountedRef.current) return;
      const cachedArticle = await OfflineService.getCachedArticleById(articleId, currentCity.slug);
      const fallback = cachedArticle || MOCK_ARTICLES.find((a) => a.id === articleId);
      if (fallback) {
        setArticle(fallback);
        setHasError(false);
      } else {
        setHasError(true);
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
        setRetryFailed(true);
        retryTimerRef.current = setTimeout(() => {
          if (isMountedRef.current) {
            setRetryFailed(false);
          }
        }, 2500);
      }
    } finally {
      if (isMountedRef.current) {
        setIsRetrying(false);
      }
    }
  }, [articleId, currentCity.slug]);

  useEffect(() => {
    if (isNaN(articleId)) return;
    let active = true;
    (async () => {
      try {
        const fetched = await apiClient<ArticleDetail>(`/article/${articleId}`);
        if (!active) return;

        const wordCount = fetched.contenu ? fetched.contenu.replace(/<[^>]*>/g, '').split(/\s+/).length : 50;
        const minutes = Math.max(1, Math.ceil(wordCount / 180));

        setArticle({
          ...fetched,
          readTime: `${minutes} min`,
          categorie: {
            id: fetched.categorie?.id ?? 1,
            libelle: fetched.categorie?.libelle ?? 'Vie Locale',
            icon: fetched.categorie?.icon ?? '🗞️',
          },
          credits:
            fetched.credits && fetched.credits.length > 0
              ? fetched.credits
              : [{ role: 'Auteur', name: 'Équipe Rédaction', anonymous: false }],
        });
        setHasError(false);
      } catch {
        if (!active) return;
        const cachedArticle = await OfflineService.getCachedArticleById(articleId, currentCity.slug);
        const fallback = cachedArticle || MOCK_ARTICLES.find((a) => a.id === articleId);
        if (fallback) {
          setArticle(fallback);
          setHasError(false);
        } else {
          setHasError(true);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [articleId, currentCity.slug]);

  const handleNativeShare = async () => {
    if (!article) return;
    await Share.share({
      title: article.titre,
      message: `${article.titre} — Lu sur Journal Collectif`,
    });
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.or} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Chargement de l&apos;article...</Text>
      </View>
    );
  }

  if (hasError || !article) {
    return (
      <View style={[styles.container, styles.center, { padding: 24, backgroundColor: theme.background }]}>
        <ErrorState
          title="Article introuvable"
          message="Cet article n'existe pas, a été supprimé ou vous ne disposez pas des droits pour le consulter."
          onRetry={handleRetry}
          isRetrying={isRetrying}
          retryFailed={retryFailed}
          titleColor={theme.text}
        />
        <Pressable onPress={() => router.back()} style={styles.errorButton}>
          <Text style={styles.errorButtonText}>Retourner au journal</Text>
        </Pressable>
      </View>
    );
  }

  const formattedDate = article.published_at || article.created_at
    ? new Date(article.published_at || article.created_at!).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Date inconnue';

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView bounces={false} contentContainerStyle={styles.scrollContent}>
        {/* HERO IMAGE & NAVIGATION */}
        <View style={styles.heroWrapper}>
          {resolveImageUrl(article.image_couverture) ? (
            <Image
              source={{ uri: resolveImageUrl(article.image_couverture)! }}
              style={styles.heroImage}
              contentFit="cover"
            />
          ) : (
            <View style={[styles.heroImage, { backgroundColor: COLORS.vert }]} />
          )}
          <View style={[StyleSheet.absoluteFill, styles.heroOverlay]} />

          <View style={styles.topBar}>
            <Pressable
              onPress={() => router.back()}
              style={styles.iconCircle}
              accessibilityLabel="Retour"
            >
              <ArrowLeft size={20} color={COLORS.blanc} />
            </Pressable>
            <Pressable
              onPress={handleNativeShare}
              style={styles.iconCircle}
              accessibilityLabel="Partager"
            >
              <Share2 size={18} color={COLORS.blanc} />
            </Pressable>
          </View>

          <View style={styles.heroBottom}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {article.categorie.icon ? `${article.categorie.icon} ` : ''}
                {article.categorie.libelle}
              </Text>
            </View>
            <Text style={styles.heroTitle}>{article.titre}</Text>
          </View>
        </View>

        {/* MÉTADONNÉES */}
        <View style={styles.metaBar}>
          <View style={styles.metaItem}>
            <Calendar size={15} color={COLORS.or} />
            <Text style={styles.metaLabel}>Publié le {formattedDate}</Text>
          </View>
          <View style={styles.metaItem}>
            <BookOpen size={15} color={COLORS.or} />
            <Text style={styles.metaLabel}>Lecture : {article.readTime || '3 min'}</Text>
          </View>
        </View>

        {/* CORPS DE L'ARTICLE */}
        <View style={styles.articleBody}>
          <SimpleMarkdownRenderer content={article.contenu} />

          {/* LIEN SOURCE EVENTUEL */}
          {article.source_link && (
            <View style={[styles.sourceBox, { backgroundColor: theme.surface }]}>
              <ExternalLink size={14} color={theme.or} />
              <Text style={[styles.sourceText, { color: theme.text }]} numberOfLines={1}>
                Source : {article.source_link}
              </Text>
            </View>
          )}

          {/* CRÉDITS ÉDITORIAUX & CONFORMITÉ RGPD */}
          <View style={[styles.creditsBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.creditsHeader}>
              <PenTool size={18} color={theme.or} />
              <Text style={[styles.creditsTitle, { color: theme.text }]}>Traçabilité &amp; Équipe Éditoriale</Text>
            </View>
            <Text style={[styles.creditsSub, { color: theme.textSecondary }]}>
              Cet article a été vérifié et modéré par la rédaction locale.
            </Text>

            {article.credits.map((credit, idx) => (
              <View key={idx} style={[styles.creditRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.creditRole, { color: theme.textSecondary }]}>{credit.role}</Text>
                <View style={styles.creditNameRow}>
                  {credit.anonymous && (
                    <ShieldCheck size={14} color={theme.or} />
                  )}
                  <Text style={[styles.creditName, { color: theme.text }]}>{credit.name}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.blanc,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 14,
    color: COLORS.champagne,
    marginTop: 14,
  },
  errorTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 20,
    color: COLORS.noir,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorSub: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.champagne,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  errorButton: {
    backgroundColor: COLORS.vert,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  errorButtonText: {
    fontFamily: FONTS.bodyBold,
    fontSize: 14,
    color: COLORS.blanc,
  },
  scrollContent: {
    paddingBottom: 48,
  },
  heroWrapper: {
    height: 340,
    width: '100%',
    position: 'relative',
    justifyContent: 'space-between',
  },
  heroImage: {
    ...StyleSheet.absoluteFill,
  },
  heroOverlay: {
    backgroundColor: 'rgba(11, 28, 16, 0.58)',
  },
  topBar: {
    marginTop: 54,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(26, 26, 26, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(254, 249, 241, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottom: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.or,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 99,
    marginBottom: 10,
  },
  badgeText: {
    fontFamily: FONTS.headingBold,
    fontSize: 11,
    color: COLORS.noir,
  },
  heroTitle: {
    fontFamily: FONTS.heading,
    fontSize: 24,
    color: COLORS.blanc,
    lineHeight: 31,
  },
  metaBar: {
    backgroundColor: COLORS.vert,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaLabel: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.blanc,
  },
  articleBody: {
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  sourceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(20, 51, 30, 0.05)',
    padding: 12,
    borderRadius: 10,
    marginTop: 16,
    marginBottom: 20,
  },
  sourceText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.vert,
    flex: 1,
  },
  creditsBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(142, 134, 113, 0.3)',
    marginTop: 24,
  },
  creditsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  creditsTitle: {
    fontFamily: FONTS.headingBold,
    fontSize: 15,
    color: COLORS.noir,
  },
  creditsSub: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.champagne,
    marginBottom: 14,
  },
  creditRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(142, 134, 113, 0.15)',
  },
  creditRole: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 12,
    color: COLORS.champagne,
  },
  creditNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  creditName: {
    fontFamily: FONTS.bodyBold,
    fontSize: 13,
    color: COLORS.noir,
  },
});
