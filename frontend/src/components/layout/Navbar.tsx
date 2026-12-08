"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Landmark,
  User,
  Settings,
  LogOut,
  Menu,
  Newspaper,
  Tag,
  Briefcase,
  Plus,
  ChevronDown,
  MapPin,
  Moon,
  Sun,
  Compass,
  Check,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import AuthModal from "@/components/features/AuthModal";
import { useAuth } from "@/context/AuthContext";
import { useJournal } from "@/context/JournalContext";
import { useTheme } from "@/context/ThemeContext";

export default function Navbar() {
  const pathname = usePathname();
  const { user, isStaff, isLoading, refreshUser, logout } = useAuth();
  const { currentJournal, journals, selectJournal, requestGeolocation } = useJournal();
  const { isDark, toggleDarkMode } = useTheme();

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const displayName = user
    ? user.firstname && user.lastname
      ? `${user.firstname} ${user.lastname}`
      : user.firstname || user.email.split("@")[0]
    : "";

  const getRoleBadge = (role: string) => {
    const r = role.toLowerCase();
    if (r === "super_admin") return "Gérant";
    if (r === "admin") return "Admin";
    if (r === "redacteur") return "Rédacteur";
    return "Citoyen";
  };

  const navLinks = [
    { name: "Actualités", href: "/", icon: Newspaper },
    { name: "Bons Plans", href: "/deals", icon: Tag },
    { name: "Outils", href: "/lost", icon: Briefcase },
  ];

  return (
    <>
      <nav
        aria-label="Navigation principale"
        className="fixed top-0 left-0 right-0 z-50 bg-blanc/90 dark:bg-[#0D1117]/90 backdrop-blur-xl border-b border-champagne/25 dark:border-white/10 h-17.5 flex items-center transition-colors"
      >
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-6">
          {/* SÉLECTEUR DE JOURNAL / TERRITOIRE (STYLE APPHEADER MOBILE) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-3 text-left rounded-xl px-2 py-1.5 hover:bg-surface/80 dark:hover:bg-white/5 transition-colors cursor-pointer min-w-0"
                aria-label={`Journal actif : ${currentJournal.nomJournal} (${currentJournal.name}). Changer de journal.`}
              >
                <div className="w-10 h-10 bg-vert rounded-xl flex items-center justify-center text-or border border-or/40 shadow-sm shrink-0">
                  <Landmark size={19} />
                </div>
                <div className="min-w-0">
                  <div className="font-montserrat font-bold text-[10px] tracking-wider uppercase text-or-accessible dark:text-[#E5C048] truncate">
                    {currentJournal.nomJournal}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-poppins font-bold text-sm sm:text-base text-noir dark:text-[#F0F6FC] truncate">
                      {currentJournal.name}
                    </span>
                    <ChevronDown size={15} className="text-vert dark:text-[#E5C048] shrink-0" />
                  </div>
                </div>
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              className="w-80 bg-blanc dark:bg-[#161B22] border-champagne/30 dark:border-white/15 rounded-2xl p-2 shadow-2xl"
            >
              <div className="px-3 py-2 flex items-center justify-between border-b border-champagne/20 dark:border-white/10 mb-1.5">
                <span className="font-poppins font-bold text-xs uppercase tracking-wider text-champagne dark:text-[#8B949E]">
                  Éditions territoriales
                </span>
                <button
                  type="button"
                  onClick={requestGeolocation}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-vert dark:text-[#E5C048] hover:underline cursor-pointer"
                >
                  <Compass size={13} /> Me localiser
                </button>
              </div>
              {journals.map((journal) => {
                const isSelected = journal.slug === currentJournal.slug;
                return (
                  <DropdownMenuItem
                    key={journal.slug}
                    onClick={() => selectJournal(journal.slug)}
                    className={`cursor-pointer rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 ${
                      isSelected
                        ? "bg-vert text-blanc dark:bg-[#142C1D]"
                        : "text-noir dark:text-[#F0F6FC] hover:bg-surface dark:hover:bg-white/5"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-poppins font-bold text-sm truncate">
                        {journal.nomJournal}
                      </div>
                      <div
                        className={`text-xs flex items-center gap-1 ${
                          isSelected ? "text-or" : "text-champagne dark:text-[#8B949E]"
                        }`}
                      >
                        <MapPin size={11} /> {journal.name} ({journal.postalCode})
                      </div>
                    </div>
                    {isSelected && <Check size={16} className="text-or shrink-0" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* LIENS DE NAVIGATION (DESKTOP) */}
          <ul className="hidden lg:flex items-center gap-1 list-none">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/" || pathname.startsWith("/articles")
                  : pathname.startsWith(link.href);
              const Icon = link.icon;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`inline-flex items-center gap-2 font-montserrat font-semibold text-sm px-4 py-2 rounded-xl transition-all ${
                      isActive
                        ? "bg-vert text-blanc dark:bg-[#142C1D] dark:text-[#E5C048]"
                        : "text-noir dark:text-[#F0F6FC] hover:bg-surface dark:hover:bg-white/5"
                    }`}
                  >
                    <Icon size={16} />
                    {link.name}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href="/submit"
                className={`inline-flex items-center gap-1.5 font-montserrat font-bold text-sm px-4 py-2 rounded-xl transition-all border ${
                  pathname === "/submit"
                    ? "bg-or text-noir border-or"
                    : "border-or/50 text-or-accessible dark:text-[#E5C048] hover:bg-or/15"
                }`}
              >
                <Plus size={16} />
                Proposer
              </Link>
            </li>
          </ul>

          {/* ACTIONS DROITE */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* CODE POSTAL DISCRET DESKTOP */}
            <span className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface dark:bg-white/5 text-xs font-semibold text-vert dark:text-[#8B949E]">
              <MapPin size={12} /> {currentJournal.postalCode}
            </span>

            {/* BOUTON MODE SOMBRE */}
            <button
              type="button"
              onClick={() => toggleDarkMode()}
              aria-label={isDark ? "Activer le mode clair" : "Activer le mode sombre"}
              className="w-9 h-9 rounded-xl border border-champagne/25 dark:border-white/15 bg-surface/70 dark:bg-white/5 flex items-center justify-center text-noir dark:text-[#E5C048] hover:scale-105 transition-transform cursor-pointer"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* STUDIO PRO POUR LE STAFF */}
            {isStaff && (
              <Link
                href="/dashboard"
                className="hidden md:inline-flex items-center gap-1.5 bg-vert text-blanc border border-or/40 px-3.5 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity"
              >
                <Settings size={14} className="text-or" /> Studio Pro
              </Link>
            )}

            {/* SESSION UTILISATEUR */}
            {isLoading ? (
              <Skeleton className="hidden md:block w-28 h-10 rounded-xl bg-champagne/20" />
            ) : !user ? (
              <Button
                onClick={() => setIsAuthModalOpen(true)}
                className="hidden md:flex items-center gap-2 bg-vert text-blanc font-montserrat font-bold text-sm px-4 py-2 rounded-xl hover:opacity-90"
              >
                <User size={15} /> Connexion
              </Button>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Menu du profil"
                    className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface dark:bg-[#161B22] border border-champagne/30 dark:border-white/15 hover:border-or transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-full bg-vert text-or flex items-center justify-center">
                      <User size={14} />
                    </div>
                    <span className="text-xs font-bold text-noir dark:text-[#F0F6FC] max-w-28 truncate">
                      {displayName}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-60 bg-blanc dark:bg-[#161B22] border-champagne/30 dark:border-white/15 rounded-2xl p-2 shadow-2xl"
                >
                  <div className="px-3 py-2.5 border-b border-champagne/20 dark:border-white/10 mb-1">
                    <div className="font-montserrat font-bold text-sm text-noir dark:text-[#F0F6FC]">
                      {displayName}
                    </div>
                    <div className="font-montserrat text-xs text-champagne dark:text-[#8B949E] truncate">
                      {user.email}
                    </div>
                    <span className="mt-1.5 inline-block bg-or text-noir font-poppins font-bold text-[10px] px-2 py-0.5 rounded-full uppercase">
                      {getRoleBadge(user.role)}
                    </span>
                  </div>
                  <DropdownMenuItem asChild className="cursor-pointer rounded-xl px-3 py-2">
                    <Link href="/profile" className="flex items-center gap-2.5 w-full font-semibold">
                      <User size={15} /> Mon Espace Citoyen
                    </Link>
                  </DropdownMenuItem>
                  {isStaff && (
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl px-3 py-2">
                      <Link href="/dashboard" className="flex items-center gap-2.5 w-full font-semibold">
                        <Settings size={15} /> Studio Pro
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator className="my-1" />
                  <DropdownMenuItem
                    onClick={logout}
                    className="cursor-pointer rounded-xl px-3 py-2 text-red-600 dark:text-red-400 font-semibold"
                  >
                    <LogOut size={15} className="mr-2" /> Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* MENU HAMBURGER MOBILE WEB */}
            <div className="lg:hidden">
              <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-noir dark:text-[#F0F6FC]"
                    aria-label="Ouvrir le menu"
                  >
                    <Menu size={22} />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="right"
                  className="bg-blanc dark:bg-[#0D1117] border-l border-champagne/25 dark:border-white/15 w-80 p-0 flex flex-col justify-between"
                >
                  <div className="p-6 space-y-6">
                    <SheetHeader className="text-left border-b border-champagne/20 dark:border-white/10 pb-4">
                      <SheetTitle className="font-poppins font-black text-base text-noir dark:text-[#F0F6FC]">
                        {currentJournal.nomJournal}
                      </SheetTitle>
                      <p className="text-xs text-champagne dark:text-[#8B949E]">
                        {currentJournal.name} ({currentJournal.postalCode})
                      </p>
                    </SheetHeader>

                    <div className="flex flex-col gap-1.5">
                      {navLinks.map((link) => {
                        const Icon = link.icon;
                        const isActive = pathname === link.href;
                        return (
                          <SheetClose key={link.href} asChild>
                            <Link
                              href={link.href}
                              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm ${
                                isActive
                                  ? "bg-vert text-blanc dark:bg-[#142C1D] dark:text-[#E5C048]"
                                  : "text-noir dark:text-[#F0F6FC] hover:bg-surface dark:hover:bg-white/5"
                              }`}
                            >
                              <Icon size={18} />
                              {link.name}
                            </Link>
                          </SheetClose>
                        );
                      })}
                      <SheetClose asChild>
                        <Link
                          href="/submit"
                          className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm text-or-accessible dark:text-[#E5C048] bg-or/10 border border-or/30 mt-1"
                        >
                          <Plus size={18} /> Proposer un article
                        </Link>
                      </SheetClose>
                      <SheetClose asChild>
                        <Link
                          href="/profile"
                          className="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm text-noir dark:text-[#F0F6FC] hover:bg-surface dark:hover:bg-white/5"
                        >
                          <User size={18} /> Espace Citoyen (Profil)
                        </Link>
                      </SheetClose>
                      {isStaff && (
                        <SheetClose asChild>
                          <Link
                            href="/dashboard"
                            className="flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm bg-vert text-or"
                          >
                            <Settings size={18} /> Studio Pro
                          </Link>
                        </SheetClose>
                      )}
                    </div>
                  </div>

                  <div className="p-6 border-t border-champagne/20 dark:border-white/10">
                    {!user ? (
                      <Button
                        onClick={() => {
                          setIsMobileOpen(false);
                          setIsAuthModalOpen(true);
                        }}
                        className="w-full bg-vert text-blanc font-bold py-5 rounded-xl"
                      >
                        <User size={16} className="mr-2" /> Se connecter
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={() => {
                          logout();
                          setIsMobileOpen(false);
                        }}
                        className="w-full border-red-500/30 text-red-600 dark:text-red-400 font-bold"
                      >
                        <LogOut size={16} className="mr-2" /> Déconnexion
                      </Button>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </nav>

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={() => {
          refreshUser();
        }}
      />
    </>
  );
}
