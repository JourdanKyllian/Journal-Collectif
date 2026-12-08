"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Upload, Send, ShieldAlert, CheckCircle2 } from "lucide-react";

import { fetchApi } from "@/lib/api";
import { AiAssistantService } from "@/lib/ai-assistant";
import { useAuth } from "@/context/AuthContext";
import { useJournal } from "@/context/JournalContext";
import AuthModal from "@/components/features/AuthModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface CategorieOption {
  id: number;
  libelle: string;
}

export default function SubmitArticlePage() {
  const router = useRouter();
  const { isLoggedIn, refreshUser } = useAuth();
  const { currentJournal } = useJournal();

  const [categories, setCategories] = useState<CategorieOption[]>([]);
  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [categorieId, setCategorieId] = useState<number>(1);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [aiPreview, setAiPreview] = useState<{
    improvedText: string;
    improvedTitle?: string;
    highlights: string[];
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  useEffect(() => {
    fetchApi<CategorieOption[]>("/v1/categorie")
      .then((cats) => {
        if (Array.isArray(cats) && cats.length > 0) {
          setCategories(cats);
          setCategorieId(cats[0].id);
        }
      })
      .catch(() => {});
  }, [currentJournal.slug]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetchApi<{ url: string }>("/v1/upload/image", {
        method: "POST",
        body: formData,
      });
      setImageUrl(res.url);
    } catch (err) {
      setErrorMsg((err as Error).message || "Erreur lors de l'envoi de l'image.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleAiRefine = async () => {
    if (!contenu.trim() && !titre.trim()) return;
    setIsRefining(true);
    try {
      const res = await AiAssistantService.refineCitizenArticle({
        title: titre,
        content: contenu,
      });
      if (res.correctionsCount === 0) {
        setSuccessMsg("Votre texte est déjà clair et bien ponctué !");
        setAiPreview(null);
      } else {
        setAiPreview({
          improvedText: res.improvedText,
          improvedTitle: res.improvedTitle,
          highlights: res.highlights,
        });
      }
    } finally {
      setIsRefining(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoggedIn) {
      setIsAuthOpen(true);
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);
    try {
      await fetchApi("/v1/article", {
        method: "POST",
        body: JSON.stringify({
          titre: titre.trim(),
          contenu: contenu.trim(),
          categorieId,
          image_couverture: imageUrl,
        }),
      });
      setSuccessMsg(
        `Article envoyé à la rédaction de ${currentJournal.nomJournal} (en attente de modération) !`
      );
      setTitre("");
      setContenu("");
      setImageUrl(null);
      setAiPreview(null);
    } catch (err) {
      setErrorMsg((err as Error).message || "Impossible de soumettre l'article.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-blanc dark:bg-[#0D1117] transition-colors py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-or-accessible dark:text-[#E5C048]">
            Participation Citoyenne • {currentJournal.nomJournal}
          </span>
          <h1 className="font-poppins font-black text-3xl text-noir dark:text-[#F0F6FC]">
            Proposer un article
          </h1>
          <p className="text-sm text-champagne dark:text-[#8B949E]">
            Votre proposition sera relue par l&apos;équipe éditoriale avant publication.
          </p>
        </div>

        {!isLoggedIn && (
          <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-amber-900 dark:text-amber-200 font-semibold">
              <ShieldAlert size={18} />
              Connectez-vous avec un compte vérifié pour publier.
            </div>
            <Button
              type="button"
              onClick={() => setIsAuthOpen(true)}
              className="bg-vert text-blanc font-bold"
            >
              Se connecter
            </Button>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-700 dark:text-red-300 font-semibold">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/30 text-sm text-green-700 dark:text-green-300 font-semibold flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={18} /> {successMsg}
            </span>
            <Button type="button" variant="outline" onClick={() => router.push("/")}>
              Accueil
            </Button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-blanc dark:bg-[#161B22] border border-champagne/25 dark:border-white/10 rounded-3xl p-6 sm:p-8 space-y-5 shadow-sm"
        >
          <div className="space-y-2">
            <Label htmlFor="titre" className="font-bold text-xs uppercase tracking-wider">
              Titre de l&apos;article *
            </Label>
            <Input
              id="titre"
              required
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Ex : Fête des voisins réussie rue Saint-Martin"
            />
          </div>

          {categories.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="categorie" className="font-bold text-xs uppercase tracking-wider">
                Rubrique
              </Label>
              <select
                id="categorie"
                value={categorieId}
                onChange={(e) => setCategorieId(Number(e.target.value))}
                className="w-full rounded-xl border border-champagne/30 dark:border-white/15 bg-blanc dark:bg-[#0D1117] px-3 py-2.5 text-sm text-noir dark:text-[#F0F6FC]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.libelle}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="contenu" className="font-bold text-xs uppercase tracking-wider">
              Contenu *
            </Label>
            <Textarea
              id="contenu"
              required
              rows={7}
              value={contenu}
              onChange={(e) => setContenu(e.target.value)}
              placeholder="Rédigez votre actualité locale..."
            />

            <button
              type="button"
              onClick={handleAiRefine}
              disabled={isRefining}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-or/15 border border-or/40 text-xs font-bold text-or-accessible dark:text-[#E5C048] hover:bg-or/25 transition-colors cursor-pointer"
            >
              <Sparkles size={14} />
              {isRefining
                ? "Analyse en cours..."
                : "✨ Améliorer la clarté (Assistant local 0 €)"}
            </button>

            {aiPreview && (
              <div className="p-4 rounded-2xl bg-surface dark:bg-white/5 border border-or/40 space-y-3">
                <div className="text-xs font-bold text-or-accessible dark:text-[#E5C048]">
                  Suggestions de l&apos;assistant : {aiPreview.highlights.join(" • ")}
                </div>
                <p className="text-sm text-noir dark:text-[#F0F6FC] italic">
                  &laquo; {aiPreview.improvedText} &raquo;
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (aiPreview.improvedTitle) setTitre(aiPreview.improvedTitle);
                      setContenu(aiPreview.improvedText);
                      setAiPreview(null);
                    }}
                    className="bg-vert text-blanc"
                  >
                    Appliquer
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setAiPreview(null)}
                  >
                    Ignorer
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="photo" className="font-bold text-xs uppercase tracking-wider">
              Photo d&apos;illustration (optionnel)
            </Label>
            <label
              htmlFor="photo"
              className="flex items-center justify-center gap-2 p-4 rounded-xl border border-dashed border-champagne/40 dark:border-white/20 cursor-pointer hover:border-or transition-colors text-sm font-semibold text-champagne dark:text-[#8B949E]"
            >
              <Upload size={16} />
              {isUploading
                ? "Envoi en cours..."
                : imageUrl
                ? "Photo ajoutée ✔ (cliquer pour changer)"
                : "Choisir une image sur votre appareil"}
              <input
                id="photo"
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-vert text-blanc font-bold py-6 rounded-xl"
          >
            <Send size={16} className="mr-2" />
            {isSubmitting ? "Envoi en cours..." : "Soumettre à la rédaction"}
          </Button>
        </form>
      </div>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={() => refreshUser()}
      />
    </div>
  );
}
