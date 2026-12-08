"use client";

import { WifiOff, MapPin, ArrowRight, X } from "lucide-react";
import { useJournal } from "@/context/JournalContext";

export default function NetworkAndLocationBanner() {
  const { isOnline, detectedJournal, selectJournal, dismissDetectedJournal } = useJournal();

  return (
    <div className="w-full">
      {!isOnline && (
        <div
          role="status"
          className="bg-amber-100 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-700/50 px-4 py-2 text-center text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center justify-center gap-2"
        >
          <WifiOff size={14} />
          <span>Mode hors-ligne détecté — affichage des données en cache local lorsque disponibles.</span>
        </div>
      )}

      {detectedJournal && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3">
          <div className="bg-blanc dark:bg-[#161B22] border border-or/40 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-vert text-or flex items-center justify-center shrink-0">
                <MapPin size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-or-accessible dark:text-[#E5C048]">
                  Commune détectée
                </p>
                <p className="text-xs sm:text-sm font-bold text-noir dark:text-[#F0F6FC] truncate">
                  Vous semblez être à {detectedJournal.name} ({detectedJournal.nomJournal})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectJournal(detectedJournal.slug)}
                className="inline-flex items-center gap-1.5 bg-vert text-blanc px-3 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                Basculer <ArrowRight size={13} />
              </button>
              <button
                type="button"
                onClick={dismissDetectedJournal}
                aria-label="Ignorer la suggestion de commune"
                className="p-1.5 text-champagne hover:text-noir dark:hover:text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
