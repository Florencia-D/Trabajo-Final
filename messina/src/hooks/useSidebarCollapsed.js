// src/hooks/useSidebarCollapsed.js
import { useState, useEffect } from "react";
import { UI_KEYS } from "../constants/ui";

export default function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const v = localStorage.getItem(UI_KEYS.SIDEBAR_COLLAPSED);
      // Por defecto colapsada si no hay preferencia guardada
      return v ? JSON.parse(v) === true : true;
    } catch { return true; }
  });

  useEffect(() => {
    try { localStorage.setItem(UI_KEYS.SIDEBAR_COLLAPSED, JSON.stringify(!!collapsed)); } catch { /* empty */ }
  }, [collapsed]);

  return [collapsed, setCollapsed];
}
