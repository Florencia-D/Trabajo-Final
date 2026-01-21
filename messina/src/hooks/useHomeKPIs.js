import { useEffect, useMemo, useState, useCallback } from "react";

export const money = (n) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(
    Number(n || 0)
  );

const todayYMD = () => {
  const d = new Date(),
    p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const parseSafe = (key) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

function computeKPIs() {
  const hoy = todayYMD();

  const mesa = parseSafe("mesa:items");
  const mesaHoy = mesa.filter((i) => String(i.fecha || "").startsWith(hoy)).length;
  const pendientes = mesa.filter((i) => (i.estado ?? "Recibido") !== "Entregado").length;
  const diag = mesa.filter((i) => (i.estado ?? "Recibido") === "En diagnóstico").length;
  const reparacion = mesa.filter((i) => i.estado === "En reparación").length;
  const listos = mesa.filter((i) => i.estado === "Listo").length;

  const stockArr = parseSafe("stock:items");
  const sku = stockArr.length;
  const alertas = stockArr.filter((s) => {
    const st = Number(s?.stock ?? 0);
    const min = Number(s?.min ?? 0);
    return st <= 0 || st < min;
  }).length;

  const fac = parseSafe("fac:comprobantes");
  const facHoy = fac.filter((c) => c?.fecha === hoy);
  const hoyTotal = facHoy.reduce((a, c) => a + Number(c?.totales?.total ?? 0), 0);
  const cntHoy = facHoy.length;

  const aud = parseSafe("aud:events");
  const audHoy = aud.filter((e) => String(e?.ts ?? "").startsWith(hoy)).length;
  const denegados = aud.filter((e) => e?.resultado === "DENEGADO").length;

  return {
    mesa: { hoy: mesaHoy, pendientes },
    st: { diag, reparacion, listos },
    stock: { sku, alertas },
    fac: { hoyTotal, cntHoy },
    aud: { hoy: audHoy, denegados }
  };
}

export default function useHomeKPIs() {
  const [version, setVersion] = useState(0); // for manual refresh
  const rawKPIs = useMemo(() => computeKPIs(), [version]);

  // expose a stable refresh function
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const onStorage = (e) => {
      // react only to our relevant keys (or to all if you prefer)
      if (!e.key) {
        // some browsers send null key on clear; refresh anyway
        refresh();
        return;
      }
      const relevant = ["mesa:items", "stock:items", "fac:comprobantes", "aud:events"];
      if (relevant.includes(e.key)) refresh();
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refresh]);

  // memoize returned shape to keep stable reference
  const k = useMemo(
    () => ({
      ...rawKPIs,
      money
    }),
    [rawKPIs]
  );

  return { ...k, refresh };
}