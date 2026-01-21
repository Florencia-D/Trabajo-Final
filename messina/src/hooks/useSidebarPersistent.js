// src/hooks/useSidebarPersistent.js
import { useEffect, useState, useCallback } from "react";
import { STORAGE_KEYS } from "../constants/ui";

export default function useSidebarPersistent(defaultCollapsed = true) {
  const read = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED);
      if (raw === null) return defaultCollapsed;                 // primera vez
      return raw === "1" || raw === "true";
    } catch {
      return defaultCollapsed;
    }
  };

  const [collapsed, setCollapsed] = useState(read);

  // persistir cada cambio
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, collapsed ? "1" : "0"); } catch {}
  }, [collapsed]);

  // sincronizar entre pestañas/ventanas
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEYS.SIDEBAR_COLLAPSED) {
        setCollapsed(e.newValue === "1" || e.newValue === "true");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback(() => setCollapsed(v => !v), []);
  const expand = useCallback(() => setCollapsed(false), []);
  const collapse = useCallback(() => setCollapsed(true), []);

  return { collapsed, setCollapsed, toggle, expand, collapse };
}
