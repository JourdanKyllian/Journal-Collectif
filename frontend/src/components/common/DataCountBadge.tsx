"use client";

import React from "react";
import { Zap } from "lucide-react";

interface DataCountBadgeProps {
  total: number;
  labelSingular?: string;
  labelPlural?: string;
  isOffline?: boolean;
}

export default function DataCountBadge({
  total,
  labelSingular = "élément",
  labelPlural = "éléments",
  isOffline = false,
}: DataCountBadgeProps) {
  const label = total <= 1 ? labelSingular : labelPlural;

  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-or/15 border border-or/30 text-xs font-bold text-or-accessible dark:text-[#E5C048]">
        {total} {label}
      </span>

      {isOffline && (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/50 text-[11px] font-bold text-amber-800 dark:text-amber-200">
          <Zap size={12} /> Hors-ligne (cache)
        </span>
      )}
    </div>
  );
}
