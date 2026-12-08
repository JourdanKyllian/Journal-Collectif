"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  FileText,
  Shield,
  Star,
  Moon,
  LogOut,
  Trash2,
  Save,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

import { fetchApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useJournal } from "@/context/JournalContext";
import AuthModal from "@/components/features/AuthModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { PaginatedResponse } from "@/lib/types";

interface CitizenContribution {
  id: number;
  titre: string;
  created_at?: string;
  statut: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, isLoggedIn, isStaff, isLoading, refreshUser, logout, deleteAccount } = useAuth();
  const { isDark, toggleDarkMode } = useTheme();
  const { currentJournal } = useJournal();

  const [activeTab, setActiveTab] = useState<"public" | "contributions" | "security" | "preferences">("public");
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [contributions, setContributions] = useState<CitizenContribution[]>([]);
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [tel, setTel] = useState("");
  const [bio, setBio] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      setFirstname(user.firstname || "");
      setLastname(user.lastname || "");
      setTel(user.tel || "");
      setBio(user.bio || "");
    }, 0);
    fetchApi<PaginatedResponse<CitizenContribution>>("/v1/article/mine?limit=50")
      .then((res) => setContributions(res.data || []))
      .catch(() => setContributions([]));
    return () => clearTimeout(t);
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      await fetchApi("/v1/profile/me", {
        method: "PATCH",
        body: JSON.stringify({ firstname, lastname, tel, bio }),
      });
      await refreshUser();
      setFeedback("Profil enregistré avec succès.");
    } catch (err) {
      setFeedback((err as Error).message || "Erreur de sauvegarde.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Supprimer définitivement votre compte et toutes vos données personnelles (Article 17 RGPD) ?"
    );
    if (!confirmed) return;
    const ok = await deleteAccount();
    if (ok) {
      router.push("/");
    }
  };

  const displayName = user
    ? user.firstname && user.lastname
      ? `${user.firstname} ${user.lastname}`
      : user.firstname || user.email.split("@")[0]
    : "Visiteur";

  return (
    <div className="flex-1 bg-blanc dark:bg-[#0D1117] transition-colors py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* EN-TÊTE PROFIL */}
        <div className="bg-vert text-blanc rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-or/30">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-or text-noir flex items-center justify-center font-poppins font-black text-2xl shrink-0">
              <User size={28} />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/15 text-or text-[10px] font-bold uppercase tracking-wider mb-1">
                {isLoggedIn ? (user?.is_phone_verified ? "Citoyen Vérifié" : "Compte Standard") : "Mode Invité"}
              </span>
              <h1 className="font-poppins font-black text-2xl">{displayName}</h1>
              <p className="text-xs text-blanc/75">
                {user?.email || `Édition active : ${currentJournal.nomJournal}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isStaff && (
              <Link
                href="/dashboard"
                className="px-4 py-2.5 rounded-xl bg-or text-noir text-xs font-bold hover:opacity-90"
              >
                Studio Pro
              </Link>
            )}
            {isLoggedIn ? (
              <Button
                variant="outline"
                onClick={logout}
                className="border-white/25 text-blanc bg-transparent hover:bg-white/10"
              >
                <LogOut size={15} className="mr-1.5" /> Déconnexion
              </Button>
            ) : (
              <Button
                onClick={() => setIsAuthOpen(true)}
                className="bg-or text-noir font-bold hover:opacity-90"
              >
                Se connecter
              </Button>
            )}
          </div>
        </div>

        {/* NAVIGATION ONGLETS */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: "public", label: "Identité", icon: User },
            { id: "contributions", label: `Contributions (${contributions.length})`, icon: FileText },
            { id: "security", label: "Sécurité & RGPD", icon: Shield },
            { id: "preferences", label: "Préférences", icon: Star },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-vert text-blanc border-vert"
                    : "bg-surface dark:bg-[#161B22] text-noir dark:text-[#F0F6FC] border-champagne/25 dark:border-white/15"
                }`}
              >
                <Icon size={15} /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* CONTENU DE L'ONGLET */}
        <div className="bg-blanc dark:bg-[#161B22] border border-champagne/25 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm">
          {isLoading ? (
            <p className="text-sm text-champagne">Chargement du profil...</p>
          ) : activeTab === "public" ? (
            !isLoggedIn ? (
              <div className="text-center py-8 space-y-4">
                <p className="text-sm text-champagne dark:text-[#8B949E]">
                  Connectez-vous pour modifier votre identité citoyenne et synchroniser vos favoris.
                </p>
                <Button onClick={() => setIsAuthOpen(true)} className="bg-vert text-blanc font-bold">
                  Se connecter
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                {feedback && (
                  <div className="p-3 rounded-xl bg-or/15 border border-or/40 text-xs font-bold text-noir dark:text-[#F0F6FC]">
                    {feedback}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="firstname">Prénom</Label>
                    <Input id="firstname" value={firstname} onChange={(e) => setFirstname(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="lastname">Nom</Label>
                    <Input id="lastname" value={lastname} onChange={(e) => setLastname(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tel">Téléphone</Label>
                  <Input id="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="+33 6 ..." />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bio">Bio citoyenne</Label>
                  <Textarea id="bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
                </div>
                <Button type="submit" disabled={isSaving} className="bg-vert text-blanc font-bold">
                  <Save size={15} className="mr-2" /> {isSaving ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </form>
            )
          ) : activeTab === "contributions" ? (
            contributions.length === 0 ? (
              <div className="text-center py-8 space-y-3">
                <p className="text-sm text-champagne dark:text-[#8B949E]">
                  Aucune contribution soumise pour le moment.
                </p>
                <Link
                  href="/submit"
                  className="inline-block px-5 py-2.5 rounded-xl bg-vert text-blanc text-xs font-bold"
                >
                  Proposer un article
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-champagne/20 dark:divide-white/10">
                {contributions.map((c) => (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-sm text-noir dark:text-[#F0F6FC]">{c.titre}</p>
                      <p className="text-xs text-champagne dark:text-[#8B949E]">
                        Statut : {c.statut}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : activeTab === "security" ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-surface dark:bg-white/5">
                <div className="flex items-center gap-3">
                  <ShieldCheck size={20} className="text-vert dark:text-[#E5C048]" />
                  <div>
                    <p className="font-bold text-sm text-noir dark:text-[#F0F6FC]">
                      Politique de Confidentialité &amp; CGU
                    </p>
                    <p className="text-xs text-champagne dark:text-[#8B949E]">
                      Consultez vos droits RGPD et la gestion des cookies HttpOnly.
                    </p>
                  </div>
                </div>
                <Link
                  href="/politique-de-confidentialite"
                  className="px-4 py-2 rounded-xl bg-vert text-blanc text-xs font-bold shrink-0"
                >
                  Consulter
                </Link>
              </div>

              {isLoggedIn && (
                <div className="p-5 rounded-2xl border border-red-500/30 bg-red-500/5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-sm text-red-600 dark:text-red-400">
                      Droit à l&apos;effacement (Article 17 RGPD)
                    </h3>
                    <p className="text-xs text-champagne dark:text-[#8B949E]">
                      Supprime définitivement votre compte et vos données personnelles.
                    </p>
                  </div>
                  <Button variant="destructive" onClick={handleDeleteAccount}>
                    <Trash2 size={15} className="mr-1.5" /> Supprimer mon compte
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Moon size={18} className="text-or" />
                  <div>
                    <p className="font-bold text-sm text-noir dark:text-[#F0F6FC]">Mode Sombre</p>
                    <p className="text-xs text-champagne dark:text-[#8B949E]">
                      Thème optimisé pour le confort nocturne
                    </p>
                  </div>
                </div>
                <Switch checked={isDark} onCheckedChange={toggleDarkMode} />
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-champagne/20 dark:border-white/10">
                <div>
                  <p className="font-bold text-sm text-noir dark:text-[#F0F6FC]">Alertes Mairie</p>
                  <p className="text-xs text-champagne dark:text-[#8B949E]">
                    Recevoir les informations urgentes de {currentJournal.shortName}
                  </p>
                </div>
                <Switch checked={alertsEnabled} onCheckedChange={setAlertsEnabled} />
              </div>

              <div className="pt-4 border-t border-champagne/20 dark:border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertTriangle size={18} className="text-red-600" />
                  <div>
                    <p className="font-bold text-sm text-noir dark:text-[#F0F6FC]">
                      Tester l&apos;état d&apos;erreur (Démo)
                    </p>
                    <p className="text-xs text-champagne dark:text-[#8B949E]">
                      Ouvrir un article inexistant (#999999)
                    </p>
                  </div>
                </div>
                <Link
                  href="/articles/999999"
                  className="px-4 py-2 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-bold"
                >
                  Tester
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={() => refreshUser()}
      />
    </div>
  );
}
