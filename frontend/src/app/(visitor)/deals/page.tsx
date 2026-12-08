"use client";

import { useState, useEffect, useMemo } from "react";
import { Sparkles, Tag, Copy, Check, Trophy, ExternalLink, Search } from "lucide-react";

import { fetchApi, resolveImageUrl } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useJournal } from "@/context/JournalContext";
import AuthModal from "@/components/features/AuthModal";
import EmptyState from "@/components/common/EmptyState";
import { Input } from "@/components/ui/input";

interface BonPlanItem {
  id: number;
  titre: string;
  description: string;
  categorie: string;
  partenaire: string;
  valeur: string;
  code_promo?: string | null;
  lien_url?: string | null;
  image?: string | null;
  date_fin?: string | null;
  est_exclusif?: boolean;
}

const FALLBACK_DEALS: BonPlanItem[] = [
  {
    id: 1,
    titre: "-20% sur l'abonnement Théâtre Municipal",
    description: "Tarif préférentiel pour les habitants inscrits sur toute la saison culturelle.",
    categorie: "billetterie",
    partenaire: "Théâtre de la Ville",
    valeur: "-20%",
    code_promo: "CULTURE20",
    date_fin: "31 déc. 2026",
    est_exclusif: true,
  },
  {
    id: 2,
    titre: "Jeu Concours : 2 Pass Festival Local",
    description: "Tentez de remporter deux pass week-end pour les concerts en plein air.",
    categorie: "concours",
    partenaire: "Comité des Fêtes",
    valeur: "Jeu Concours",
    date_fin: "20 déc. 2026",
    est_exclusif: true,
  },
];

const CATEGORIES = [
  { id: "all", label: "Tous", icon: "🌟" },
  { id: "billetterie", label: "Billetterie", icon: "🎟️" },
  { id: "concours", label: "Concours", icon: "🎁" },
  { id: "code_promo", label: "Codes promo", icon: "🏷️" },
  { id: "restauration", label: "Sorties & Restos", icon: "🍽️" },
];

export default function DealsPage() {
  const { isLoggedIn, refreshUser } = useAuth();
  const { currentJournal } = useJournal();

  const [deals, setDeals] = useState<BonPlanItem[]>(FALLBACK_DEALS);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [participatedIds, setParticipatedIds] = useState<number[]>([]);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchApi<BonPlanItem[]>("/v1/bon-plan")
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setDeals(data);
        }
      })
      .catch(() => {
        if (active) setDeals(FALLBACK_DEALS);
      });
    return () => {
      active = false;
    };
  }, [currentJournal.slug]);

  const filteredDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deals.filter((d) => {
      const catMatch = activeCategory === "all" || d.categorie === activeCategory;
      const searchMatch =
        !q ||
        d.titre.toLowerCase().includes(q) ||
        d.partenaire.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [deals, activeCategory, searchQuery]);

  const handleCopyCode = async (deal: BonPlanItem) => {
    if (!deal.code_promo) return;
    await navigator.clipboard?.writeText(deal.code_promo).catch(() => {});
    setCopiedId(deal.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleParticipate = (deal: BonPlanItem) => {
    if (!isLoggedIn) {
      setIsAuthOpen(true);
      return;
    }
    if (!participatedIds.includes(deal.id)) {
      setParticipatedIds((prev) => [...prev, deal.id]);
    }
  };

  return (
    <div className="flex-1 bg-blanc dark:bg-[#0D1117] transition-colors pb-16">
      {/* EN-TÊTE */}
      <div className="bg-vert text-blanc py-12 px-4 sm:px-6 border-b border-or/25">
        <div className="max-w-7xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 bg-or text-noir font-poppins font-bold text-xs px-3 py-1 rounded-full">
            <Sparkles size={13} /> AVANTAGES LECTEURS
          </span>
          <h1 className="font-poppins font-black text-3xl sm:text-4xl">
            Privilèges &amp; Bons Plans
          </h1>
          <p className="text-sm sm:text-base text-blanc/80 max-w-2xl">
            Tarifs négociés et jeux-concours proposés par les acteurs locaux de {currentJournal.name}.
          </p>
        </div>
      </div>

      {/* FILTRES & RECHERCHE */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-vert text-blanc border-vert"
                      : "bg-surface dark:bg-[#161B22] text-noir dark:text-[#F0F6FC] border-champagne/25 dark:border-white/15"
                  }`}
                >
                  {cat.icon} {cat.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-champagne" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une offre..."
              className="pl-10 bg-surface dark:bg-[#161B22] border-champagne/30 dark:border-white/15 rounded-xl"
            />
          </div>
        </div>

        {filteredDeals.length === 0 ? (
          <EmptyState
            icon={Tag}
            title="Aucune offre trouvée"
            description="Aucun bon plan ne correspond à vos critères dans cette édition."
            actionLabel="Réinitialiser les filtres"
            onAction={() => {
              setSearchQuery("");
              setActiveCategory("all");
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDeals.map((deal) => {
              const isCopied = copiedId === deal.id;
              const isParticipated = participatedIds.includes(deal.id);
              return (
                <div
                  key={deal.id}
                  className="bg-blanc dark:bg-[#161B22] border border-champagne/25 dark:border-white/10 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-lg transition-shadow"
                >
                  <div>
                    {resolveImageUrl(deal.image) && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={resolveImageUrl(deal.image)!}
                        alt={deal.titre}
                        className="w-full h-44 object-cover"
                      />
                    )}
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-or-accessible dark:text-[#E5C048]">
                          {deal.partenaire}
                        </span>
                        <span className="bg-or text-noir font-poppins font-bold text-xs px-2.5 py-0.5 rounded-full">
                          {deal.valeur}
                        </span>
                      </div>
                      <h3 className="font-poppins font-bold text-lg text-noir dark:text-[#F0F6FC]">
                        {deal.titre}
                      </h3>
                      <p className="text-sm text-noir/75 dark:text-[#8B949E] leading-relaxed">
                        {deal.description}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 pt-0 flex flex-wrap items-center gap-2.5">
                    {deal.code_promo && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(deal)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-vert text-blanc text-xs font-bold hover:opacity-90 cursor-pointer"
                      >
                        {isCopied ? <Check size={14} /> : <Copy size={14} />}
                        {isCopied ? "Copié !" : `Code : ${deal.code_promo}`}
                      </button>
                    )}
                    {deal.categorie === "concours" && (
                      <button
                        type="button"
                        onClick={() => handleParticipate(deal)}
                        className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                          isParticipated
                            ? "bg-green-600 text-white"
                            : "bg-or text-noir hover:opacity-90"
                        }`}
                      >
                        <Trophy size={14} />
                        {isParticipated ? "Participation enregistrée" : "Je participe !"}
                      </button>
                    )}
                    {deal.lien_url && (
                      <a
                        href={deal.lien_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-champagne/30 dark:border-white/15 text-xs font-semibold text-noir dark:text-[#F0F6FC]"
                      >
                        <ExternalLink size={14} /> Voir
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={() => refreshUser()}
      />
    </div>
  );
}
