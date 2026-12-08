"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { TenantStorage } from "@/lib/api";

export interface JournalCity {
  slug: string;
  name: string;
  shortName: string;
  postalCode: string;
  department: string;
  nomJournal: string;
  typeJournal: string;
  coordinates: { latitude: number; longitude: number };
}

export const JOURNALS: JournalCity[] = [
  {
    slug: "collectif-chalonnais",
    name: "Châlons-en-Champagne",
    shortName: "Châlons",
    postalCode: "51000",
    department: "Marne (51)",
    nomJournal: "Collectif Chalonnais",
    typeJournal: "Journal associatif indépendant",
    coordinates: { latitude: 48.9567, longitude: 4.3644 },
  },
  {
    slug: "mairie-epernay",
    name: "Épernay",
    shortName: "Épernay",
    postalCode: "51200",
    department: "Marne (51)",
    nomJournal: "Épernay Actu",
    typeJournal: "Journal municipal & associatif",
    coordinates: { latitude: 49.0436, longitude: 3.9559 },
  },
  {
    slug: "echo-epernay",
    name: "Épernay (L'Écho)",
    shortName: "Écho Épernay",
    postalCode: "51200",
    department: "Marne (51)",
    nomJournal: "L'Écho d'Épernay",
    typeJournal: "Média associatif de quartier",
    coordinates: { latitude: 49.0436, longitude: 3.9559 },
  },
  {
    slug: "chateau-thierry",
    name: "Château-Thierry",
    shortName: "Château-Thierry",
    postalCode: "02400",
    department: "Aisne (02)",
    nomJournal: "Le Courrier Castel",
    typeJournal: "Journal territorial citoyen",
    coordinates: { latitude: 49.0465, longitude: 3.4034 },
  },
  {
    slug: "vitry-le-francois",
    name: "Vitry-le-François",
    shortName: "Vitry",
    postalCode: "51300",
    department: "Marne (51)",
    nomJournal: "Vitry Ensemble",
    typeJournal: "Journal local participatif",
    coordinates: { latitude: 48.7247, longitude: 4.5861 },
  },
];

export function calculateHaversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

interface JournalContextType {
  currentJournal: JournalCity;
  journals: JournalCity[];
  selectJournal: (slug: string) => void;
  userCoords: { latitude: number; longitude: number } | null;
  detectedJournal: JournalCity | null;
  requestGeolocation: () => void;
  dismissDetectedJournal: () => void;
  isOnline: boolean;
}

const JournalContext = createContext<JournalContextType>({
  currentJournal: JOURNALS[0],
  journals: JOURNALS,
  selectJournal: () => {},
  userCoords: null,
  detectedJournal: null,
  requestGeolocation: () => {},
  dismissDetectedJournal: () => {},
  isOnline: true,
});

export function JournalProvider({ children }: { children: React.ReactNode }) {
  const [currentSlug, setCurrentSlug] = useState<string>("collectif-chalonnais");
  const [userCoords, setUserCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [detectedJournal, setDetectedJournal] = useState<JournalCity | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    const saved = TenantStorage.getTenant();
    const timer = setTimeout(() => {
      if (JOURNALS.some((j) => j.slug === saved)) {
        setCurrentSlug(saved);
      }
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    }, 0);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const currentJournal =
    JOURNALS.find((j) => j.slug === currentSlug) || JOURNALS[0];

  const selectJournal = useCallback((slug: string) => {
    TenantStorage.setTenant(slug);
    setCurrentSlug(slug);
    setDetectedJournal(null);
    window.dispatchEvent(new CustomEvent("jc-journal-changed", { detail: slug }));
  }, []);

  const requestGeolocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setUserCoords(coords);

        let closest: JournalCity | null = null;
        let minDist = Infinity;
        for (const j of JOURNALS) {
          const dist = calculateHaversineMeters(
            coords.latitude,
            coords.longitude,
            j.coordinates.latitude,
            j.coordinates.longitude
          );
          if (dist < minDist) {
            minDist = dist;
            closest = j;
          }
        }
        if (closest && minDist < 25000 && closest.slug !== currentSlug) {
          setDetectedJournal(closest);
        }
      },
      () => {
        // Repli silencieux si l'utilisateur refuse la géolocalisation Web
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  }, [currentSlug]);

  const dismissDetectedJournal = useCallback(() => {
    setDetectedJournal(null);
  }, []);

  return (
    <JournalContext.Provider
      value={{
        currentJournal,
        journals: JOURNALS,
        selectJournal,
        userCoords,
        detectedJournal,
        requestGeolocation,
        dismissDetectedJournal,
        isOnline,
      }}
    >
      {children}
    </JournalContext.Provider>
  );
}

export function useJournal() {
  return useContext(JournalContext);
}
