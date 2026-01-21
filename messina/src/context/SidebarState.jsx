// src/context/SidebarState.jsx
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { STORAGE_KEYS } from "../constants/ui";

const SidebarCtx = createContext(null);

export function SidebarProvider({ children }) {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED);
      // default: colapsada si no existe
      if (raw == null) { localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, "1"); return true; }
      return raw === "1" || raw === "true";
    } catch { return true; }
  });

  // persistir y sincronizar entre pestañas
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, collapsed ? "1" : "0"); } catch { /* empty */ }
  }, [collapsed]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEYS.SIDEBAR_COLLAPSED) {
        setCollapsed(e.newValue === "1" || e.newValue === "true");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo(() => ({ collapsed, setCollapsed, toggle: () => setCollapsed(v => !v) }), [collapsed]);
  return <SidebarCtx.Provider value={value}>{children}</SidebarCtx.Provider>;
}

export function useSidebar() {
  const ctx = useContext(SidebarCtx);
  if (!ctx) throw new Error("useSidebar debe usarse dentro de <SidebarProvider>");
  return ctx;
}
