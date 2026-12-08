"use client";

import React from "react";
import { AlertTriangle, RefreshCw, Loader2 } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry: () => void;
  isRetrying?: boolean;
  retryFailed?: boolean;
}

export default function ErrorState({
  title = "Impossible de charger les données",
  message = "Une erreur est survenue lors de la connexion au serveur. Vérifiez votre réseau.",
  onRetry,
  isRetrying = false,
  retryFailed = false,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center bg-blanc dark:bg-[#161B22] border border-red-500/20 rounded-3xl">
      <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/25 flex items-center justify-center mb-4 text-red-600">
        <AlertTriangle size={30} />
      </div>
      <h3 className="font-poppins font-bold text-lg text-noir dark:text-[#F0F6FC] mb-2">
        {title}
      </h3>
      <p className="text-sm text-champagne dark:text-[#8B949E] max-w-md mb-6 leading-relaxed">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-blanc transition-colors cursor-pointer ${
          retryFailed && !isRetrying
            ? "bg-red-600 hover:bg-red-700"
            : "bg-noir dark:bg-vert hover:opacity-90"
        } ${isRetrying ? "opacity-75 cursor-wait" : ""}`}
      >
        {isRetrying ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <RefreshCw size={15} />
        )}
        <span>
          {isRetrying
            ? "Tentative..."
            : retryFailed
            ? "Échec — Réessayer"
            : "Réessayer"}
        </span>
      </button>
    </div>
  );
}
