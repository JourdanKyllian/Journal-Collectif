"use client";

import Link from "next/link";
import { LucideIcon, CalendarDays, BookOpen, Bookmark } from "lucide-react";
import { resolveImageUrl } from "@/lib/api";

interface ArticleCardProps {
  title: string;
  excerpt: string;
  categorie: string;
  date: string;
  readTime: string;
  icon: LucideIcon;
  gradientClass: string;
  href?: string;
  imageUrl?: string | null;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}

export default function ArticleCard({
  title,
  excerpt,
  categorie,
  date,
  readTime,
  icon: Icon,
  gradientClass,
  href = "#",
  imageUrl,
  isFavorite = false,
  onToggleFavorite,
}: ArticleCardProps) {
  const resolvedImage = resolveImageUrl(imageUrl);

  return (
    <div className="group relative bg-blanc dark:bg-[#161B22] border border-champagne/25 dark:border-white/10 rounded-2xl overflow-hidden transition-all hover:-translate-y-1 hover:shadow-xl hover:border-or/50 flex flex-col">
      {onToggleFavorite && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleFavorite();
          }}
          aria-label={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-vert/75 backdrop-blur-sm border border-white/25 flex items-center justify-center text-blanc hover:scale-105 transition-transform cursor-pointer"
        >
          <Bookmark
            size={16}
            className={isFavorite ? "text-or fill-or" : "text-blanc"}
          />
        </button>
      )}

      <Link href={href} className="flex flex-col flex-1 cursor-pointer">
        <div
          className={`h-48 relative overflow-hidden flex items-center justify-center ${
            !resolvedImage ? gradientClass : "bg-vert/10"
          }`}
        >
          {resolvedImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={resolvedImage}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <Icon
              size={48}
              className="text-blanc opacity-90 group-hover:scale-110 transition-transform duration-300"
            />
          )}
          <span className="absolute bottom-3 left-3 bg-or text-noir font-poppins font-bold text-[11px] px-3 py-1 rounded-full shadow-md z-10">
            {categorie}
          </span>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-poppins font-bold text-base sm:text-lg text-noir dark:text-[#F0F6FC] leading-snug mb-2 line-clamp-2 group-hover:text-vert dark:group-hover:text-[#E5C048] transition-colors">
              {title}
            </h3>
            <p className="text-sm text-noir/75 dark:text-[#8B949E] line-clamp-2 leading-relaxed mb-4">
              {excerpt}
            </p>
          </div>

          <div className="flex items-center justify-between text-xs text-noir/65 dark:text-[#8B949E] pt-3 border-t border-champagne/20 dark:border-white/10">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={13} /> {date}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <BookOpen size={13} /> {readTime}
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
