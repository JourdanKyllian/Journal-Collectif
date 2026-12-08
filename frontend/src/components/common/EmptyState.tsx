"use client";

import React from "react";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-blanc dark:bg-[#161B22] border border-champagne/25 dark:border-white/10 rounded-3xl">
      <div className="w-16 h-16 rounded-full bg-surface dark:bg-white/5 flex items-center justify-center mb-4 text-champagne dark:text-[#8B949E]">
        <Icon size={30} />
      </div>
      <h3 className="font-poppins font-bold text-lg text-noir dark:text-[#F0F6FC] mb-2">
        {title}
      </h3>
      <p className="text-sm text-champagne dark:text-[#8B949E] max-w-md mb-6 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-5 py-2.5 rounded-xl bg-vert text-blanc text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
