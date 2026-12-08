"use client";

import React from "react";
import { ThemeProvider } from "@/context/ThemeContext";
import { JournalProvider } from "@/context/JournalContext";
import { AuthProvider } from "@/context/AuthContext";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <JournalProvider>
        <AuthProvider>{children}</AuthProvider>
      </JournalProvider>
    </ThemeProvider>
  );
}
