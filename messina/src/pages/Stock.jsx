import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  Boxes,
  Search,
  Building2,
  AlertTriangle,
  FileDown,
  ScanBarcode,
  ArrowLeftRight,
  Plus,
  Minus,
  DollarSign,
  Tags,
  X,
} from "lucide-react";
import Sidebar from "../components/Sidebar";

const UI_KEY = "ui:sidebar-collapsed";

const CATEGORIAS = [
  "Impresora fiscal",
  "Balanza",
  "Controlador fiscal",
  "Accesorio",
];

const SUCURSALES = ["Casa Central", "Sucursal Centro", "Sucursal Sur"];
const STORE_KEY = "stock:items";

const SEED = [
  {
    id: "SKU-715-CC",
    sku: "H-715",
    nombre: "Hasar 715",
    categoria: "Impresora fiscal",
    sucursal: "Casa Central",
    stock: 3,
    min: 5,
    costo: 450000,
    precio: 690000,
    ultimo: "2025-09-18 12:10",
  },
  {
    id: "SKU-LEXA-CC",
    sku: "K-LEXA",
    nombre: "Kretz Lexa 80mm",
    categoria: "Balanza",
    sucursal: "Casa Central",
    stock: 12,
    min: 6,
    costo: 210000,
    precio: 320000,
    ultimo: "2025-09-17 16:00",
  },
];

function todayIsoLocal() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(
    d.getHours()
  )}:${p(d.getMinutes())}`;
}

function money(n) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n || 0);
}

function usePersistedStock() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      setItems(raw ? JSON.parse(raw) : SEED);
    } catch {
      setItems(SEED);
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(items));
    } catch {
      /* ignore */
    }
  }, [items]);
  return [items, setItems];
}

function exportCSV(rows, filename = "stock.csv") {
  const headers = [
    "sku",
    "nombre",
    "categoria",
    "sucursal",
    "stock",
    "min",
    "costo",
    "precio",
    "ultimo",
  ];
  const body = rows.map((r) =>
    headers.map((h) => String(r[h] ?? "").replaceAll(";", ",")).join(";")
  );
  const csv = [headers.join(";"), ...body].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Stock_Nuevo() {
  const [items, setItems] = usePersistedStock();

  // sidebar
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(UI_KEY) === "1"
  );
  useEffect(() => {
    try {
      localStorage.setItem(UI_KEY, collapsed ? "1" : "0");
    } catch {}
  }, [collapsed]);
  const leftPad = collapsed ? 84 : 256;

  // filtros
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Todas");
  const [suc, setSuc] = useState("Todas");
  const [soloBajo, setSoloBajo] = useState(false);
  const [sort, setSort] = useState("critico");
  const [scan, setScan] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [admin, setAdmin] = useState(false);

  // modals
  const [showNew, setShowNew] = useState(false);
  const [detailItem, setDetailItem] = useState(null);

  // paginación
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const rowsAll = useMemo(() => {
    const list = items.map((r) => ({
      ...r,
      estado: r.stock <= 0 ? "Sin stock" : r.stock < r.min ? "Bajo" : "OK",
      reponer: Math.max(0, r.min - r.stock),
    }));
    return list
      .filter((r) =>
        !q
          ? true
          : [r.sku, r.nombre].join(" ").toLowerCase().includes(q.toLowerCase())
      )
      .filter((r) => (cat === "Todas" ? true : r.categoria === cat))
      .filter((r) => (suc === "Todas" ? true : r.sucursal === suc))
      .filter((r) => (!soloBajo ? true : r.stock <= 0 || r.stock < r.min))
      .sort((a, b) => {
        if (sort === "nombre") return a.nombre.localeCompare(b.nombre);
        if (sort === "stock") return a.stock - b.stock;
        const prio = (v) => (v.stock <= 0 ? 0 : v.stock < v.min ? 1 : 2);
        const pd = prio(a) - prio(b);
        return pd !== 0 ? pd : a.stock - b.stock;
      });
  }, [items, q, cat, suc, soloBajo, sort]);

  const total = rowsAll.length;
  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const rows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return rowsAll.slice(start, start + pageSize);
  }, [rowsAll, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [q, cat, suc, soloBajo, sort, pageSize]);

  // buscar por SKU
  useEffect(() => {
    if (!scan) return;
    const hit = items.find((x) => x.sku.toLowerCase() === scan.toLowerCase());
    if (hit) {
      setExpanded(hit.id);
      const el = document.getElementById(`row-${hit.id}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [scan, items]);

  function updateStock(id, delta) {
    setItems((prev) =>
      prev.map((x) =>
        x.id === id
          ? {
              ...x,
              stock: Math.max(0, x.stock + delta),
              ultimo: todayIsoLocal(),
            }
          : x
      )
    );
  }

  function transferir(id, aSucursal, cant) {
    if (!aSucursal || cant <= 0) return;
    const item = items.find((x) => x.id === id);
    if (!item) return;
    if (item.stock < cant) {
      alert("Cantidad mayor al stock actual.");
      return;
    }
    const targetId = `${item.sku}-${aSucursal
      .replace(/\s+/g, "")
      .slice(0, 3)
      .toUpperCase()}`;
    setItems((prev) => {
      const resta = prev.map((x) =>
        x.id === id
          ? {
              ...x,
              stock: x.stock - cant,
              ultimo: todayIsoLocal(),
            }
          : x
      );
      const existe = resta.find(
        (x) => x.sku === item.sku && x.sucursal === aSucursal
      );
      if (existe) {
        return resta.map((x) =>
          x.sku === item.sku && x.sucursal === aSucursal
            ? {
                ...x,
                stock: x.stock + cant,
                ultimo: todayIsoLocal(),
              }
            : x
        );
      } else {
        return [
          ...resta,
          {
            id: targetId,
            sku: item.sku,
            nombre: item.nombre,
            categoria: item.categoria,
            sucursal: aSucursal,
            stock: cant,
            min: item.min,
            costo: item.costo,
            precio: item.precio,
            ultimo: todayIsoLocal(),
          },
        ];
      }
    });
  }

  function setPrecio(id, campo, valor) {
    setItems((prev) =>
      prev.map((x) =>
        x.id === id
          ? {
              ...x,
              [campo]: Number.isNaN(+valor) ? x[campo] : +valor,
            }
          : x
      )
    );
  }

  function handleAddProduct(data) {
    const suf = data.sucursal.replace(/\s+/g, "").slice(0, 3).toUpperCase();
    const id = `${data.sku || "SKU"}-${suf}-${Date.now().toString(36)}`;
    const nuevo = {
      id,
      sku: data.sku,
      nombre: data.nombre,
      categoria: data.categoria,
      sucursal: data.sucursal,
      stock: Number(data.stock) || 0,
      min: Number(data.min) || 0,
      costo: Number(data.costo) || 0,
      precio: Number(data.precio) || 0,
      ultimo: todayIsoLocal(),
    };
    setItems((prev) => [...prev, nuevo]);
  }

  // KPIs
  const kpi = useMemo(() => {
    const criticos = rowsAll.filter((r) => r.stock <= 0).length;
    const bajos = rowsAll.filter((r) => r.stock > 0 && r.stock < r.min).length;
    const sucCount = new Set(rowsAll.map((r) => r.sucursal)).size;
    const costoTotal = rowsAll.reduce(
      (acc, r) => acc + (r.costo || 0) * (r.stock || 0),
      0
    );
    const precioTotal = rowsAll.reduce(
      (acc, r) => acc + (r.precio || 0) * (r.stock || 0),
      0
    );
    const margen =
      precioTotal > 0
        ? Math.round(((precioTotal - costoTotal) / precioTotal) * 100)
        : 0;
    return { criticos, bajos, sucCount, costoTotal, precioTotal, margen };
  }, [rowsAll]);

  return (
    <div className="min-h-dvh w-full bg-[#0C2135]">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />

      <main
        className="transition-[padding] duration-300 bg-[#0C2135]"
        style={{ paddingLeft: leftPad }}
      >
        <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
          {/* HEADER */}
          <section className="card px-5 py-4 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#F1EEEA] via-white to-[#E5F0FA]">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#4E5A62]">
                <Boxes className="h-4 w-4 text-[#005598]" />
                <span>Gestión de stock</span>
              </div>
              <h1 className="mt-1 text-2xl font-bold text-[#201E1E]">
                Stock Messina
              </h1>
              <p className="mt-1 text-sm text-[#4E5A62]">
                Control rápido de existencias por sucursal, con alertas de
                faltantes y movimientos en segundos.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowNew(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[#00559833] bg-[#005598] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00437a] hover:border-[#005598] shadow-md shadow-[#0055981a] transition-colors"
              >
                <Plus className="h-4 w-4" />
                Nuevo producto
              </button>
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/80 px-4 py-2 text-sm text-[#201E1E] hover:bg-neutral-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Volver al inicio
              </Link>
            </div>
          </section>

          {/* KPIs */}
          <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: "Items", value: rowsAll.length, Icon: Boxes },
              { label: "Críticos", value: kpi.criticos, Icon: AlertTriangle },
              { label: "Bajo stock", value: kpi.bajos, Icon: Tags },
              { label: "Sucursales", value: kpi.sucCount, Icon: Building2 },
              {
                label: "Costo total",
                value: money(kpi.costoTotal),
                Icon: DollarSign,
              },
              {
                label: "Potencial venta",
                value: money(kpi.precioTotal),
                Icon: DollarSign,
              },
            ].map(({ label, value, Icon }) => (
              <motion.div
                key={label}
                whileHover={{ y: -3, scale: 1.01 }}
                className="card p-3.5 flex items-center gap-3 border border-slate-100"
              >
                <div className="p-3 rounded-2xl bg-primary/10">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wide text-primary/80">
                    {label}
                  </p>
                  <p className="text-lg font-semibold truncate">{value}</p>
                </div>
              </motion.div>
            ))}
          </section>
          <div className="text-xs flex items-center gap-2 text-slate-100/80">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            <span>
              Margen estimado sobre venta:{" "}
              <span className="font-semibold text-white">{kpi.margen}%</span>
            </span>
          </div>

          {/* FILTROS */}
          <section className="card mt-2 p-4 lg:p-5 flex flex-wrap items-center gap-3 lg:gap-4 sticky top-3 z-10 border border-slate-100/80 backdrop-blur-sm bg-white/95">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 opacity-70" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por nombre o SKU…"
                className="input pl-10 w-64 md:w-72"
              />
            </div>

            <select
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              className="input h-10"
            >
              <option value="Todas">Todas las categorías</option>
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={suc}
              onChange={(e) => setSuc(e.target.value)}
              className="input h-10 w-44 md:w-56"
            >
              <option value="Todas">Todas las sucursales</option>
              {SUCURSALES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm bg-neutral-50/60">
              <input
                type="checkbox"
                className="rounded"
                checked={soloBajo}
                onChange={(e) => setSoloBajo(e.target.checked)}
              />
              <span>Solo bajo stock</span>
            </label>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input h-10"
            >
              <option value="critico">Orden: Crítico primero</option>
              <option value="stock">Orden: Stock ascendente</option>
              <option value="nombre">Orden: Nombre A→Z</option>
            </select>

            <div className="relative">
              <ScanBarcode className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 opacity-70" />
              <input
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                placeholder="Escanear / escribir SKU…"
                className="input pl-10 w-48 md:w-56"
              />
            </div>

            <div className="flex items-center gap-2 ml-auto md:ml-0">
              <span className="text-xs opacity-70">Por página</span>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(+e.target.value)}
                className="input h-9 w-24"
              >
                {[6, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <button
                onClick={() => exportCSV(rowsAll)}
                className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs md:text-sm hover:bg-neutral-50"
              >
                <FileDown className="h-4 w-4" /> Exportar CSV
              </button>

              <label className="inline-flex items-center gap-2 text-xs md:text-sm opacity-80 bg-neutral-50/60 px-3 py-2 rounded-xl border">
                <input
                  type="checkbox"
                  checked={admin}
                  onChange={(e) => setAdmin(e.target.checked)}
                />
                <span>Modo Admin (editar precio/costo)</span>
              </label>
            </div>
          </section>

          {/* LISTA */}
          <section className="mt-4 grid grid-cols-1 gap-4">
            {rows.length === 0 ? (
              <div className="card border-dashed border-2 p-10 text-center opacity-80">
                No hay resultados con los filtros actuales.
              </div>
            ) : (
              <AnimatePresence mode="popLayout">
                {rows.map((r) => (
                  <StockRow
                    key={r.id}
                    r={r}
                    expanded={expanded}
                    setExpanded={setExpanded}
                    admin={admin}
                    updateStock={updateStock}
                    transferir={transferir}
                    setPrecio={setPrecio}
                    onView={() => setDetailItem(r)}
                  />
                ))}
              </AnimatePresence>
            )}
          </section>

          {/* Paginación */}
          <section className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-100/90">
            <div>
              Mostrando{" "}
              <strong className="text-white">
                {total === 0 ? 0 : (page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, total)}
              </strong>{" "}
              de <strong className="text-white">{total}</strong> registros
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-slate-400 px-3 py-1 text-slate-100 disabled:opacity-40 hover:bg-slate-100 hover:text-[#0C2135]"
              >
                Anterior
              </button>
              <span>
                Página <strong className="text-white">{page}</strong> /{" "}
                {maxPage}
              </span>
              <button
                disabled={page >= maxPage}
                onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
                className="rounded-xl border border-slate-400 px-3 py-1 text-slate-100 disabled:opacity-40 hover:bg-slate-100 hover:text-[#0C2135]"
              >
                Siguiente
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* MODALES */}
      {showNew && (
        <NewProductModal
          onClose={() => setShowNew(false)}
          onSave={(data) => {
            handleAddProduct(data);
            setShowNew(false);
          }}
        />
      )}

      {detailItem && (
        <ProductDetailModal
          item={detailItem}
          onClose={() => setDetailItem(null)}
        />
      )}
    </div>
  );
}

/* ---------- Row ---------- */
function StockRow({
  r,
  expanded,
  setExpanded,
  admin,
  updateStock,
  transferir,
  setPrecio,
  onView,
}) {
  const [qty, setQty] = useState(1);
  const [dest, setDest] = useState(SUCURSALES.find((s) => s !== r.sucursal));
  const isLow = r.stock <= 0 || r.stock < r.min;
  const open = expanded === r.id;

  const pillClasses =
    r.stock <= 0
      ? "bg-red-50 text-red-700 border-red-200"
      : r.stock < r.min
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-emerald-50 text-emerald-700 border-emerald-200";

  return (
    <motion.div
      id={`row-${r.id}`}
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      whileHover={{ y: -2 }}
      className={`card p-4 border border-slate-100 ${
        isLow ? "ring-1 ring-red-100" : "hover:border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl border text-primary bg-slate-50">
            <Boxes className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-primary">
              {r.nombre}{" "}
              <span className="font-normal opacity-70">· {r.sku}</span>
            </p>
            <p className="truncate text-sm opacity-80">
              {r.categoria} · {r.sucursal}
            </p>
            <p className="text-xs opacity-70">Último mov.: {r.ultimo || "—"}</p>
          </div>
        </div>

        <div className="shrink-0 text-right flex flex-col items-end gap-1">
          <div className="inline-flex items-center gap-2">
            <p className="text-2xl font-bold leading-none">{r.stock}</p>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${pillClasses}`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {r.stock <= 0
                ? "Sin stock"
                : r.stock < r.min
                ? "Bajo stock"
                : "OK"}
            </span>
          </div>
          <p className="text-[11px] opacity-80">
            Min: {r.min} · Rep.: {r.reponer}
          </p>
          <p className="mt-1 text-sm inline-flex items-center gap-1">
            <DollarSign className="h-4 w-4 text-primary" />
            {money(r.precio)}
          </p>
        </div>
      </div>

      {/* Acciones */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border px-2 py-1 bg-neutral-50/70">
          <button
            onClick={() => updateStock(r.id, -qty)}
            className="rounded-lg border px-2 py-1 text-xs hover:bg-neutral-100"
            title="Salida"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
            className="w-16 input h-8 text-center"
          />
          <button
            onClick={() => updateStock(r.id, +qty)}
            className="rounded-lg border px-2 py-1 text-xs hover:bg-neutral-100"
            title="Entrada"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {[+1, +5, -1, -5].map((d) => (
          <button
            key={d}
            onClick={() => updateStock(r.id, d)}
            className="rounded-xl border px-2 py-1 text-xs hover:bg-neutral-50"
          >
            {d > 0 ? `+${d}` : d}
          </button>
        ))}

        <div className="inline-flex items-center gap-2 rounded-xl border px-2 py-1 bg-neutral-50/70">
          <ArrowLeftRight className="h-4 w-4 text-primary" />
          <select
            value={dest}
            onChange={(e) => setDest(e.target.value)}
            className="input h-8 w-40"
          >
            {SUCURSALES.filter((s) => s !== r.sucursal).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            onClick={() => transferir(r.id, dest, qty)}
            className="rounded-lg border px-2 py-1 text-xs hover:bg-neutral-100"
          >
            Transferir
          </button>
        </div>

        <button
          onClick={() => setExpanded(open ? null : r.id)}
          className="rounded-xl border px-3 py-1 text-xs text-primary hover:bg-neutral-50"
        >
          {open ? "Ocultar" : "Detalles"}
        </button>

        <button
          onClick={onView}
          className="rounded-xl border px-3 py-1 text-xs text-[#201E1E] hover:bg-neutral-50"
        >
          Ver ficha
        </button>
      </div>

      {/* Detalles extendidos */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="details"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <Info label="SKU" value={r.sku} />
              <Info label="Categoría" value={r.categoria} />
              <Info label="Sucursal" value={r.sucursal} />
              <Info label="Reposición sugerida" value={r.reponer} />
              <div>
                <p className="opacity-80 text-xs font-medium">Costo</p>
                {admin ? (
                  <input
                    type="number"
                    value={r.costo}
                    onChange={(e) => setPrecio(r.id, "costo", e.target.value)}
                    className="mt-0.5 input h-9"
                  />
                ) : (
                  <p className="mt-0.5">{money(r.costo)}</p>
                )}
              </div>
              <div>
                <p className="opacity-80 text-xs font-medium">Precio</p>
                {admin ? (
                  <input
                    type="number"
                    value={r.precio}
                    onChange={(e) => setPrecio(r.id, "precio", e.target.value)}
                    className="mt-0.5 input h-9"
                  />
                ) : (
                  <p className="mt-0.5">{money(r.precio)}</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <p className="opacity-80 text-xs font-medium">{label}</p>
      <p className="mt-0.5">{String(value ?? "—")}</p>
    </div>
  );
}

/* ---------- MODAL NUEVO PRODUCTO ---------- */
function NewProductModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    sku: "",
    nombre: "",
    categoria: CATEGORIAS[0],
    sucursal: SUCURSALES[0],
    stock: 0,
    min: 0,
    costo: 0,
    precio: 0,
  });

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    if (!form.sku.trim() || !form.nombre.trim()) {
      alert("Completá al menos SKU y Nombre.");
      return;
    }
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="max-w-4xl w-full rounded-3xl bg-white shadow-2xl text-[#201E1E] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-neutral-50/70">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#4E5A62]">
              Stock · Alta rápida
            </p>
            <p className="text-lg font-bold">Nuevo producto</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border px-2 py-1 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-[1.2fr,1.4fr] gap-5">
            <div className="space-y-4">
              <div className="rounded-2xl border bg-neutral-50 p-3 text-xs text-[#4E5A62] space-y-1.5">
                <p className="font-semibold text-[11px] uppercase tracking-[0.18em]">
                  Tip
                </p>
                <p>
                  Usá un <span className="font-semibold">SKU</span> consistente
                  para que después el escáner y la búsqueda sean más rápidos.
                </p>
                <p>
                  Podés dejar el stock inicial en 0 y ajustarlo luego desde los
                  movimientos.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm font-medium text-[#4E5A62]">
                    SKU
                  </span>
                  <input
                    value={form.sku}
                    onChange={(e) => handleChange("sku", e.target.value)}
                    className="mt-1 input w-full"
                    placeholder="Código interno / del proveedor"
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-[#4E5A62]">
                    Nombre
                  </span>
                  <input
                    value={form.nombre}
                    onChange={(e) => handleChange("nombre", e.target.value)}
                    className="mt-1 input w-full"
                    placeholder="Descripción corta del producto"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm font-medium text-[#4E5A62]">
                    Categoría
                  </span>
                  <select
                    value={form.categoria}
                    onChange={(e) => handleChange("categoria", e.target.value)}
                    className="mt-1 input w-full"
                  >
                    {CATEGORIAS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-medium text-[#4E5A62]">
                    Sucursal
                  </span>
                  <select
                    value={form.sucursal}
                    onChange={(e) => handleChange("sucursal", e.target.value)}
                    className="mt-1 input w-full"
                  >
                    {SUCURSALES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-[#4E5A62]">
                Stock inicial
              </span>
              <input
                type="number"
                min={0}
                value={form.stock}
                onChange={(e) => handleChange("stock", Number(e.target.value))}
                className="mt-1 input w-full"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-[#4E5A62]">
                Stock mínimo
              </span>
              <input
                type="number"
                min={0}
                value={form.min}
                onChange={(e) => handleChange("min", Number(e.target.value))}
                className="mt-1 input w-full"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-[#4E5A62]">Costo</span>
              <input
                type="number"
                min={0}
                value={form.costo}
                onChange={(e) => handleChange("costo", Number(e.target.value))}
                className="mt-1 input w-full"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-[#4E5A62]">Precio</span>
              <input
                type="number"
                min={0}
                value={form.precio}
                onChange={(e) => handleChange("precio", Number(e.target.value))}
                className="mt-1 input w-full"
              />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-3 border-t bg-neutral-50">
          <span className="text-xs text-[#4E5A62]">
            Podés editar estos datos luego desde la ficha del producto.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs hover:bg-neutral-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="btn-primary text-xs inline-flex items-center gap-2 px-4 py-1.5"
            >
              <Plus className="h-4 w-4" /> Guardar producto
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- MODAL DETALLE PRODUCTO ---------- */
function ProductDetailModal({ item, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="max-w-3xl w-full rounded-3xl bg-white shadow-2xl text-[#201E1E] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-neutral-50/70">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#4E5A62]">
              Ficha de producto
            </p>
            <p className="text-lg font-bold">
              {item.nombre}{" "}
              <span className="font-normal text-sm text-[#4E5A62]">
                · {item.sku}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border px-2 py-1 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <Info label="Categoría" value={item.categoria} />
          <Info label="Sucursal" value={item.sucursal} />
          <Info label="Stock actual" value={item.stock} />
          <Info label="Stock mínimo" value={item.min} />
          <Info label="Costo" value={money(item.costo)} />
          <Info label="Precio" value={money(item.precio)} />
          <Info label="Reposición sugerida" value={item.reponer} />
          <Info label="Último movimiento" value={item.ultimo || "—"} />
        </div>

        <div className="px-6 py-3 border-t bg-neutral-50 text-xs text-[#4E5A62]">
          Información de stock interna · No se muestra al cliente.
        </div>
      </div>
    </div>
  );
}
