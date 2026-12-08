"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Car,
  Plus,
  Backpack,
  Key,
  Smartphone,
  MapPin,
  Compass,
  Zap,
  X,
} from "lucide-react";

import LostObjectCard, { ObjectStatus } from "@/components/features/LostObjectCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useJournal, calculateHaversineMeters } from "@/context/JournalContext";
import AuthModal from "@/components/features/AuthModal";

interface ParkingApiItem {
  id: number;
  name: string;
  type: string;
  total: number;
  available: number;
  has_sensors: boolean;
  affluence_mediane?: string;
  ev_spots?: number;
  free_grace_period?: string;
  distance?: string;
  address: string;
  status_note?: string;
  latitude?: number;
  longitude?: number;
}

interface LostApiItem {
  id: number;
  type_declaration: "perdu" | "trouve";
  name_object: string;
  description?: string;
  lieu_presume: string;
  created_at?: string;
}

const FALLBACK_PARKINGS: ParkingApiItem[] = [
  {
    id: 1,
    name: "Parking Centre-Ville",
    type: "Souterrain",
    total: 220,
    available: 142,
    has_sensors: true,
    ev_spots: 6,
    free_grace_period: "30 min gratuites",
    distance: "250 m",
    address: "Place du Marché",
    status_note: "Capteurs connectés • Fluide",
  },
  {
    id: 2,
    name: "Parking Gare SNCF",
    type: "Surface",
    total: 150,
    available: 48,
    has_sensors: true,
    ev_spots: 4,
    free_grace_period: "20 min gratuites",
    distance: "650 m",
    address: "Parvis de la Gare",
    status_note: "Capteurs connectés • Affluence modérée",
  },
];

const FALLBACK_LOST = [
  {
    id: 1,
    reference: "#OBJ-0042",
    title: "Sac à dos imperméable",
    location: "Place du Marché",
    date: "Récent",
    status: "perdu" as ObjectStatus,
    icon: Backpack,
  },
  {
    id: 2,
    reference: "#OBJ-0041",
    title: "Trousseau de clés",
    location: "Avenue de la République",
    date: "Récent",
    status: "trouve" as ObjectStatus,
    icon: Key,
  },
];

export default function ToolsPage() {
  const { isLoggedIn, refreshUser } = useAuth();
  const { currentJournal, userCoords, requestGeolocation } = useJournal();

  const [activeTool, setActiveTool] = useState<"lost" | "parking">("lost");
  const [lostFilter, setLostFilter] = useState<"all" | "perdu" | "trouve">("all");
  const [lostItems, setLostItems] = useState(FALLBACK_LOST);
  const [parkings, setParkings] = useState<ParkingApiItem[]>(FALLBACK_PARKINGS);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDeclareOpen, setIsDeclareOpen] = useState(false);

  const [declType, setDeclType] = useState<"perdu" | "trouve">("perdu");
  const [declName, setDeclName] = useState("");
  const [declLocation, setDeclLocation] = useState("");
  const [declDesc, setDeclDesc] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchApi<LostApiItem[]>("/v1/declaration-objet").catch(() => null),
      fetchApi<ParkingApiItem[]>("/v1/parking").catch(() => null),
    ]).then(([lostData, parkingData]) => {
      if (!active) return;
      if (Array.isArray(lostData) && lostData.length > 0) {
        setLostItems(
          lostData.map((o) => ({
            id: o.id,
            reference: `#OBJ-${String(o.id).padStart(4, "0")}`,
            title: o.name_object,
            location: o.lieu_presume,
            date: o.created_at
              ? new Date(o.created_at).toLocaleDateString("fr-FR")
              : "Récent",
            status: o.type_declaration as ObjectStatus,
            icon: o.type_declaration === "perdu" ? Smartphone : Key,
          }))
        );
      } else {
        setLostItems(FALLBACK_LOST);
      }

      if (Array.isArray(parkingData) && parkingData.length > 0) {
        setParkings(parkingData);
      } else {
        setParkings(FALLBACK_PARKINGS);
      }
    });
    return () => {
      active = false;
    };
  }, [currentJournal.slug]);

  const filteredLost = useMemo(() => {
    if (lostFilter === "all") return lostItems;
    return lostItems.filter((item) => item.status === lostFilter);
  }, [lostItems, lostFilter]);

  const handleOpenDeclare = () => {
    if (!isLoggedIn) {
      setIsAuthOpen(true);
      return;
    }
    setIsDeclareOpen(true);
  };

  const handleSubmitDeclaration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!declName.trim() || !declLocation.trim()) return;
    try {
      await fetchApi("/v1/declaration-objet", {
        method: "POST",
        body: JSON.stringify({
          type_declaration: declType,
          name_object: declName.trim(),
          lieu_presume: declLocation.trim(),
          description: declDesc.trim(),
        }),
      });
    } catch {
      // fallback ajout local immédiat
    }
    setLostItems((prev) => [
      {
        id: Date.now(),
        reference: `#OBJ-${Math.floor(1000 + Math.random() * 9000)}`,
        title: declName.trim(),
        location: declLocation.trim(),
        date: "Aujourd'hui",
        status: declType as ObjectStatus,
        icon: declType === "perdu" ? Smartphone : Key,
      },
      ...prev,
    ]);
    setDeclName("");
    setDeclLocation("");
    setDeclDesc("");
    setIsDeclareOpen(false);
  };

  return (
    <div className="flex-1 bg-blanc dark:bg-[#0D1117] transition-colors pb-16">
      {/* EN-TÊTE */}
      <div className="bg-vert text-blanc py-12 px-4 sm:px-6 border-b border-or/25">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="font-poppins font-black text-3xl sm:text-4xl mb-2">
              Outils <span className="text-or">Citoyens</span>
            </h1>
            <p className="text-sm sm:text-base text-blanc/80">
              Objets perdus / trouvés et disponibilité des parkings à {currentJournal.name}.
            </p>
          </div>

          {/* SÉLECTEUR SEGMENTÉ (OBJETS PERDUS | PARKINGS) */}
          <div className="inline-flex bg-noir/40 p-1 rounded-2xl border border-white/15 self-start">
            <button
              type="button"
              onClick={() => setActiveTool("lost")}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                activeTool === "lost"
                  ? "bg-or text-noir shadow-sm"
                  : "text-blanc/80 hover:text-blanc"
              }`}
            >
              <Search size={16} /> Objets Perdus
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("parking")}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                activeTool === "parking"
                  ? "bg-or text-noir shadow-sm"
                  : "text-blanc/80 hover:text-blanc"
              }`}
            >
              <Car size={16} /> Parkings
            </button>
          </div>
        </div>
      </div>

      {/* CONTENU */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {activeTool === "lost" ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {[
                  { id: "all", label: "Tous" },
                  { id: "perdu", label: "Perdus" },
                  { id: "trouve", label: "Trouvés" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLostFilter(f.id as "all" | "perdu" | "trouve")}
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border cursor-pointer ${
                      lostFilter === f.id
                        ? "bg-vert text-blanc border-vert"
                        : "bg-surface dark:bg-[#161B22] text-noir dark:text-[#F0F6FC] border-champagne/25 dark:border-white/15"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <Button
                onClick={handleOpenDeclare}
                className="bg-or text-noir font-bold rounded-xl hover:opacity-90"
              >
                <Plus size={16} className="mr-1.5" /> Déclarer un objet
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredLost.map((obj) => (
                <LostObjectCard
                  key={obj.id}
                  reference={obj.reference}
                  title={obj.title}
                  location={obj.location}
                  date={obj.date}
                  status={obj.status}
                  icon={obj.icon}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-champagne dark:text-[#8B949E]">
                Consultez l&apos;affluence et les bornes électriques en direct.
              </p>
              <button
                type="button"
                onClick={requestGeolocation}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-vert text-blanc text-xs font-bold hover:opacity-90 cursor-pointer"
              >
                <Compass size={14} className="text-or" />
                {userCoords ? "Position GPS active" : "Calculer ma distance (GPS)"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {parkings.map((p) => {
                const distMeters =
                  userCoords && p.latitude && p.longitude
                    ? calculateHaversineMeters(
                        userCoords.latitude,
                        userCoords.longitude,
                        p.latitude,
                        p.longitude
                      )
                    : null;
                const displayDist =
                  distMeters !== null
                    ? distMeters < 1000
                      ? `${distMeters} m`
                      : `${(distMeters / 1000).toFixed(1)} km`
                    : p.distance || "Centre-ville";

                return (
                  <div
                    key={p.id}
                    className="bg-blanc dark:bg-[#161B22] border border-champagne/25 dark:border-white/10 rounded-2xl p-6 space-y-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-or-accessible dark:text-[#E5C048]">
                          {p.type} • {displayDist}
                        </span>
                        <h3 className="font-poppins font-bold text-lg text-noir dark:text-[#F0F6FC]">
                          {p.name}
                        </h3>
                        <p className="text-xs text-champagne dark:text-[#8B949E] flex items-center gap-1 mt-0.5">
                          <MapPin size={12} /> {p.address}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="font-poppins font-black text-2xl text-vert dark:text-[#22C55E]">
                          {p.has_sensors ? p.available : "—"}
                        </div>
                        <div className="text-[11px] text-champagne dark:text-[#8B949E]">
                          / {p.total} places
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {p.free_grace_period && (
                        <span className="px-2.5 py-1 rounded-lg bg-surface dark:bg-white/5 text-noir dark:text-[#F0F6FC] font-semibold">
                          {p.free_grace_period}
                        </span>
                      )}
                      {p.ev_spots !== undefined && p.ev_spots > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-green-500/10 text-green-700 dark:text-green-400 font-semibold">
                          <Zap size={12} /> {p.ev_spots} bornes VE
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* MODALE DÉCLARATION OBJET */}
      {isDeclareOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitDeclaration}
            className="bg-blanc dark:bg-[#161B22] border border-champagne/30 dark:border-white/15 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-poppins font-bold text-lg text-noir dark:text-[#F0F6FC]">
                Déclarer un objet
              </h2>
              <button
                type="button"
                onClick={() => setIsDeclareOpen(false)}
                aria-label="Fermer"
                className="p-1 text-champagne cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(["perdu", "trouve"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDeclType(t)}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    declType === t
                      ? "bg-vert text-blanc border-vert"
                      : "bg-surface dark:bg-white/5 text-noir dark:text-[#F0F6FC] border-champagne/25"
                  }`}
                >
                  {t === "perdu" ? "Objet perdu" : "Objet trouvé"}
                </button>
              ))}
            </div>
            <Input
              required
              value={declName}
              onChange={(e) => setDeclName(e.target.value)}
              placeholder="Nom de l'objet (ex: Trousseau de clés)"
            />
            <Input
              required
              value={declLocation}
              onChange={(e) => setDeclLocation(e.target.value)}
              placeholder="Lieu présumé"
            />
            <Input
              value={declDesc}
              onChange={(e) => setDeclDesc(e.target.value)}
              placeholder="Description (couleur, signes distinctifs...)"
            />
            <Button type="submit" className="w-full bg-vert text-blanc font-bold">
              Envoyer la déclaration
            </Button>
          </form>
        </div>
      )}

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={() => refreshUser()}
      />
    </div>
  );
}
