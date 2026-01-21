// src/Facturacion.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft, Receipt, Search, FileDown, Plus, Minus, Trash2, Percent, Calculator,
  Building2, User, Printer, MessageSquare
} from "lucide-react";

/** Facturación – Pantalla completa + mejoras UX
 * - Autocompletar por SKU desde localStorage["stock:items"]
 * - Sticky Totales/Acciones
 * - Atajos: Ctrl+Enter (Emitir), Ctrl+I (Imprimir), Ctrl+N (Agregar ítem)
 * - Validaciones y vista de impresión en A4
 */

const STORE_FAC = "fac:comprobantes";
const STORE_FAC_NEXT = "fac:next";
const STORE_STOCK = "stock:items";

const TIPOS = ["Factura A","Factura B","Factura C","Nota de Crédito A","Nota de Crédito B","Nota de Crédito C","Presupuesto"];
const ALICUOTAS = [21, 10.5, 0];
const COND_IVA = ["Responsable Inscripto","Monotributo","Consumidor Final"];
const SUCURSALES = ["Sucursal Tucuman","Sucursal Termas"];

const money = (n) =>
  new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 2 }).format(Number(n || 0));

const todayYMD = () => {
  const d = new Date(); const p = (n) => String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;
};

function useComprobantes() {
  const [list, setList] = useState([]);
  const [next, setNext] = useState(1);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_FAC);
      setList(raw ? JSON.parse(raw) : []);
      const nn = localStorage.getItem(STORE_FAC_NEXT);
      setNext(nn ? Number(nn) : 1);
    } catch { setList([]); setNext(1); }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_FAC, JSON.stringify(list));
      localStorage.setItem(STORE_FAC_NEXT, String(next));
    } catch { /* empty */ }
  }, [list, next]);
  return [list, setList, next, setNext];
}

function formatNumero(n) {
  const pv = "0001";
  const s = String(n).padStart(8, "0");
  return `${pv}-${s}`;
}

function computeTotals(items, descuentoPct, percep) {
  const d = Math.max(0, Number(descuentoPct || 0)) / 100;
  let neto21 = 0, neto105 = 0, neto0 = 0;
  items.forEach((it) => {
    const q = Math.max(0, Number(it.cant || 0));
    const p = Math.max(0, Number(it.precio || 0));
    const base = q * p * (1 - d);
    const al = Number(it.iva || 21);
    if (al === 21) neto21 += base;
    else if (al === 10.5) neto105 += base;
    else neto0 += base;
  });
  const iva21 = neto21 * 0.21;
  const iva105 = neto105 * 0.105;
  const iva = iva21 + iva105;
  const neto = neto21 + neto105 + neto0;
  const percepciones = Math.max(0, Number(percep || 0));
  const total = neto + iva + percepciones;
  return { neto21, neto105, neto0, iva21, iva105, iva, neto, percepciones, total };
}

function exportCSV(rows, filename = "comprobantes.csv") {
  const headers = ["numero","tipo","fecha","sucursal","cliente","cuit","cond_iva","items","neto","iva","percepciones","total"];
  const body = rows.map((r) =>
    [r.numero,r.tipo,r.fecha,r.sucursal,r.cliente?.nombre||"",r.cliente?.cuit||"",r.cliente?.condIva||"",
     r.items?.length ?? 0, r.totales?.neto ?? 0, r.totales?.iva ?? 0, r.totales?.percepciones ?? 0, r.totales?.total ?? 0]
      .map((v)=>String(v).replaceAll(";",",")).join(";")
  );
  const csv = [headers.join(";"), ...body].join("\n");
  const blob = new Blob([csv], { type:"text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href=url; a.download=filename; a.click();
  URL.revokeObjectURL(url);
}

/* ------ Helpers de impresión y WhatsApp ------ */
function escapeHTML(s=""){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
function printComprobanteView(data) {
  const h = `
<!doctype html><html><head><meta charset="utf-8">
<title>${escapeHTML(data.tipo)} ${escapeHTML(data.numero)}</title>
<style>
*{box-sizing:border-box} body{font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Arial; margin:0; padding:24px; color:#111}
.wrap{max-width:840px;margin:0 auto;border:1px solid #e5e7eb;border-radius:16px;padding:20px}
h1{font-size:18px;margin:0} .muted{color:#6b7280} .right{text-align:right}
.table{width:100%; border-collapse:collapse; margin-top:10px}
.table th,.table td{border:1px solid #e5e7eb; padding:8px; font-size:13px} .table th{background:#f8fafc}
.row{display:flex; gap:16px; margin:6px 0} .col{flex:1}
.total{font-weight:700}
@media print{body{padding:0}.wrap{border:none;border-radius:0}}
</style></head><body>
<div class="wrap">
  <div class="row" style="align-items:flex-start">
    <div class="col">
      <h1>${escapeHTML(data.tipo)} <span class="muted">· ${escapeHTML(data.numero)}</span></h1>
      <div class="muted">Fecha: ${escapeHTML(data.fecha)} · Sucursal: ${escapeHTML(data.sucursal)}</div>
    </div>
    <div class="col right">
      <div><strong>Cliente:</strong> ${escapeHTML(data.cliente?.nombre||"—")}</div>
      ${data.cliente?.cuit ? `<div><strong>CUIT:</strong> ${escapeHTML(data.cliente.cuit)}</div>` : ""}
      <div class="muted">${escapeHTML(data.cliente?.condIva||"—")}</div>
    </div>
  </div>

  <table class="table">
    <thead><tr><th>SKU</th><th>Descripción</th><th class="right">Cant.</th><th class="right">P. Unit</th><th class="right">IVA</th><th class="right">Subtotal</th></tr></thead>
    <tbody>
      ${data.items.map(it=>{
        const q = Math.max(0, Number(it.cant||0));
        const p = Math.max(0, Number(it.precio||0));
        const d = Math.max(0, Number(data.descuentoPct||0))/100;
        const sub = q*p*(1-d);
        return `<tr>
          <td>${escapeHTML(it.sku||"")}</td>
          <td>${escapeHTML(it.desc||"")}</td>
          <td class="right">${q}</td>
          <td class="right">${money(p)}</td>
          <td class="right">${Number(it.iva||0)}%</td>
          <td class="right">${money(sub)}</td>
        </tr>`;
      }).join("")}
    </tbody>
  </table>

  <div class="row" style="margin-top:10px">
    <div class="col">
      <div class="muted">Descuento aplicado: ${Number(data.descuentoPct||0)}%</div>
      ${data.percep ? `<div class="muted">Percepciones: ${money(data.percep)}</div>` : ""}
    </div>
    <div class="col right">
      <div>Neto: <strong>${money(data.totales.neto)}</strong></div>
      <div>IVA: <strong>${money(data.totales.iva)}</strong></div>
      <div>Percepciones: <strong>${money(data.totales.percepciones)}</strong></div>
      <div class="total" style="font-size:18px;margin-top:4px">TOTAL: ${money(data.totales.total)}</div>
    </div>
  </div>
</div>
<script>window.onload=()=>setTimeout(()=>window.print(),350)</script>
</body></html>
`.trim();
  const w = window.open("", "_blank", "noopener,noreferrer");
  if (!w) return alert("Permití ventanas emergentes para imprimir.");
  w.document.open(); w.document.write(h); w.document.close();
}

function normalizePhoneForWa(raw) {
  if (!raw) return null;
  let d = String(raw).replace(/[^0-9]/g,"");
  if (d.startsWith("549")) return d;
  if (d.startsWith("54")) return d.replace(/^54/,"549");
  if (d.startsWith("0")) d = d.slice(1);
  return `549${d}`;
}
function waPresupuestoLink({ cliente, numero, totales }) {
  const phone = normalizePhoneForWa(cliente?.tel || cliente?.telefono || "");
  const lines = [
    `Hola ${cliente?.nombre||""}, te enviamos el *PRESUPUESTO* ${numero}.`,
    `Importe total: ${money(totales?.total||0)}.`,
    `Cualquier consulta nos escribís por acá.`
  ];
  const txt = encodeURIComponent(lines.join("\n"));
  return phone ? `https://wa.me/${phone}?text=${txt}` : `https://wa.me/?text=${txt}`;
}

export default function Facturacion() {
  const [comprobantes, setComprobantes, nextN, setNextN] = useComprobantes();

  const [form, setForm] = useState({
    tipo: TIPOS[0],
    fecha: todayYMD(),
    sucursal: SUCURSALES[0],
    cliente: "",
    cuit: "",
    condIva: COND_IVA[0],
    tel: "",
    descuentoPct: 0,
    percep: 0,
    descontarStock: false,
    items: [{ sku: "", desc: "", cant: 1, precio: 0, iva: 21 }],
  });

  // Filtros registro
  const [q, setQ] = useState("");
  const [tipoF, setTipoF] = useState("Todos");
  const [sucF, setSucF] = useState("Todas");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  // Carga de stock para autocompletar
  const [stock, setStock] = useState([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_STOCK);
      setStock(raw ? JSON.parse(raw) : []);
    } catch { setStock([]); }
  }, []);

  // Atajos
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === "enter") { e.preventDefault(); emitir(); }
      if (e.ctrlKey && e.key.toLowerCase() === "i") { e.preventDefault(); window.print(); }
      if (e.ctrlKey && e.key.toLowerCase() === "n") { e.preventDefault(); addItem(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const tot = useMemo(
    () => computeTotals(form.items, form.descuentoPct, form.percep),
    [form.items, form.descuentoPct, form.percep]
  );

  const kpi = useMemo(() => {
    const hoy = todayYMD();
    const ofToday = comprobantes.filter((c) => c.fecha === hoy);
    const ventasHoy = ofToday.reduce((acc, c) => acc + (c.totales?.total || 0), 0);
    const cntHoy = ofToday.length;
    const ticket = cntHoy ? ventasHoy / cntHoy : 0;
    const ivaHoy = ofToday.reduce((acc, c) => acc + (c.totales?.iva || 0), 0);
    return { ventasHoy, cntHoy, ticket, ivaHoy };
  }, [comprobantes]);

  const regRows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const dFrom = from ? new Date(from) : null;
    const dTo = to ? new Date(to) : null;
    return comprobantes
      .filter((r) => !s ? true : [r.numero,r.tipo,r.cliente?.nombre,r.cliente?.cuit].join(" ").toLowerCase().includes(s))
      .filter((r) => (tipoF === "Todos" ? true : r.tipo === tipoF))
      .filter((r) => (sucF === "Todas" ? true : r.sucursal === sucF))
      .filter((r) => (!from ? true : new Date(r.fecha) >= dFrom))
      .filter((r) => (!to ? true : new Date(r.fecha) <= dTo))
      .sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
  }, [comprobantes, q, tipoF, sucF, from, to]);

  function setItem(idx, patch) {
    setForm((f) => ({ ...f, items: f.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)) }));
  }
  function addItem() {
    setForm((f) => ({ ...f, items: [...f.items, { sku: "", desc: "", cant: 1, precio: 0, iva: 21 }] }));
  }
  function removeItem(i) {
    setForm((f) => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  }

  // Autocompletar por SKU
  function onBlurSKU(i, sku) {
    if (!sku) return;
    const hit = stock.find((s) => s.sku?.toLowerCase() === sku.toLowerCase() && s.sucursal === form.sucursal)
            || stock.find((s) => s.sku?.toLowerCase() === sku.toLowerCase());
    if (hit) {
      setItem(i, {
        sku: hit.sku,
        desc: hit.nombre || "",
        precio: Number(hit.precio || 0),
      });
    }
  }

  function emitir() {
    if (!String(form.cliente).trim()) return alert("Ingresá el nombre del cliente");
    const valido = form.items.some((it) => Number(it.cant) > 0 && Number(it.precio) > 0);
    if (!valido) return alert("Agregá al menos un ítem con cantidad y precio");

    const numero = formatNumero(nextN);
    const data = {
      id: `CBTE-${Date.now().toString().slice(-6)}`,
      numero,
      tipo: form.tipo,
      fecha: form.fecha,
      sucursal: form.sucursal,
      cliente: { nombre: form.cliente, cuit: form.cuit, condIva: form.condIva, tel: form.tel },
      items: form.items,
      descuentoPct: Number(form.descuentoPct || 0),
      percep: Number(form.percep || 0),
      totales: tot,
    };

    setComprobantes((prev) => [data, ...prev]);
    setNextN((n) => n + 1);

    if (form.descontarStock) tryDescontarStock(form);

    // reset parcial
    setForm((f) => ({
      ...f,
      cliente: "", cuit: "", tel: "",
      items: [{ sku: "", desc: "", cant: 1, precio: 0, iva: 21 }],
      descuentoPct: 0, percep: 0,
    }));

    alert(`Comprobante ${numero} emitido.`);
  }

  function tryDescontarStock(f) {
    try {
      const raw = localStorage.getItem(STORE_STOCK);
      if (!raw) return;
      let stock = JSON.parse(raw);
      f.items.forEach((it) => {
        if (!it.sku || !it.cant) return;
        const idx = stock.findIndex((x) => x.sku === it.sku && x.sucursal === f.sucursal);
        if (idx >= 0) stock[idx] = { ...stock[idx], stock: Math.max(0, Number(stock[idx].stock || 0) - Number(it.cant||0)) };
      });
      localStorage.setItem(STORE_STOCK, JSON.stringify(stock));
    } catch { /* empty */ }
  }

  const inputBase = "w-full rounded-xl border-2 border-[#A9ABAE] bg-white px-3 py-2 text-[#201E1E] placeholder:text-[#4E5A62]";

  return (
    <div className="min-h-dvh w-screen bg-[#F1EEEA] grid grid-rows-[auto_1fr_auto]">
      {/* Header */}
      <header className="bg-[#DF5438] text-white">
        <div className="mx-auto w-[80vw] px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-wide uppercase">Facturación</h1>
          <a href="#/" className="hidden sm:inline-flex items-center gap-2 rounded-xl border-2 border-white/70 px-3 py-1 text-sm hover:bg-white/10">
            <ChevronLeft className="h-4 w-4" /> Volver
          </a>
        </div>
      </header>

      {/* Main */}
      <main className="min-h-0">
        <div className="mx-auto w-[80vw] h-full px-6 py-6 flex flex-col min-h-0">
          {/* KPIs */}
          <section className="mb-4 grid grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
            {[
              { label: "Ventas hoy", value: money(kpi.ventasHoy), Icon: Receipt },
              { label: "Comprobantes", value: kpi.cntHoy, Icon: Receipt },
              { label: "Ticket promedio", value: money(kpi.ticket), Icon: Calculator },
              { label: "IVA hoy", value: money(kpi.ivaHoy), Icon: Percent },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="rounded-2xl border-2 border-[#A9ABAE] bg-white p-4 flex items-center gap-3">
                <Icon className="h-6 w-6 text-[#005598]" />
                <div>
                  <p className="text-xs uppercase tracking-wide text-[#DF5438]">{label}</p>
                  <p className="text-xl font-semibold text-[#201E1E]">{value}</p>
                </div>
              </div>
            ))}
          </section>

          {/* Emisión + Registro */}
          <section className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6 grow min-h-0">
            {/* Form principal */}
            <div className="flex flex-col min-h-0">
              <div className="rounded-3xl border-2 border-[#A9ABAE] bg-white p-5 flex-1 min-h-0 overflow-auto">
                <h2 className="mb-4 text-lg font-bold text-[#005598]">Nuevo comprobante</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-[#4E5A62]">Tipo</span>
                    <select value={form.tipo} onChange={(e)=>setForm(s=>({...s,tipo:e.target.value}))} className={inputBase}>
                      {TIPOS.map((t)=><option key={t} value={t}>{t}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[#4E5A62]">Fecha</span>
                    <input type="date" value={form.fecha} onChange={(e)=>setForm(s=>({...s,fecha:e.target.value}))} className={inputBase}/>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[#4E5A62]">Sucursal</span>
                    <div className="inline-flex items-center gap-2 w-full">
                      <Building2 className="h-4 w-4 text-[#005598]" />
                      <select value={form.sucursal} onChange={(e)=>setForm(s=>({...s,sucursal:e.target.value}))} className={inputBase}>
                        {SUCURSALES.map((s)=><option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-[#4E5A62]">Cliente</span>
                      <div className="inline-flex items-center gap-2 w-full">
                        <User className="h-4 w-4 text-[#005598]" />
                        <input value={form.cliente} onChange={(e)=>setForm(s=>({...s,cliente:e.target.value}))} className={inputBase} placeholder="Nombre / Razón social"/>
                      </div>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[#4E5A62]">CUIT</span>
                      <input value={form.cuit} onChange={(e)=>setForm(s=>({...s,cuit:e.target.value}))} className={inputBase} placeholder="20-xxxxxxxx-x"/>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-[#4E5A62]">Condición IVA</span>
                      <select value={form.condIva} onChange={(e)=>setForm(s=>({...s,condIva:e.target.value}))} className={inputBase}>
                        {COND_IVA.map((c)=><option key={c} value={c}>{c}</option>)}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[#4E5A62]">Teléfono (opcional)</span>
                      <input value={form.tel} onChange={(e)=>setForm(s=>({...s,tel:e.target.value}))} className={inputBase} placeholder="+54 9 ..."/>
                    </label>
                  </div>
                </div>

                {/* Ítems */}
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#005598]">Ítems</h3>
                    <button onClick={addItem} className="inline-flex items-center gap-2 rounded-xl border-2 border-[#005598] bg-[#005598] px-3 py-1.5 text-xs font-medium text-white">
                      <Plus className="h-4 w-4" /> Agregar ítem (Ctrl+N)
                    </button>
                  </div>

                  <div className="grid grid-cols-12 gap-2 text-[13px] font-medium text-[#4E5A62]">
                    <div className="col-span-2">SKU</div>
                    <div className="col-span-5">Descripción</div>
                    <div className="col-span-1 text-right">Cant.</div>
                    <div className="col-span-2 text-right">Precio</div>
                    <div className="col-span-1 text-right">IVA</div>
                    <div className="col-span-1 text-right">Subtotal</div>
                  </div>

                  <div className="mt-1 space-y-2">
                    {form.items.map((it, i) => {
                      const q = Math.max(0, Number(it.cant || 0));
                      const p = Math.max(0, Number(it.precio || 0));
                      const d = Math.max(0, Number(form.descuentoPct || 0)) / 100;
                      const sub = q * p * (1 - d);
                      return (
                        <div key={i} className="grid grid-cols-12 gap-2 items-center">
                          <input
                            value={it.sku}
                            onChange={(e)=>setItem(i,{ sku:e.target.value })}
                            onBlur={(e)=>onBlurSKU(i, e.target.value)}
                            className="col-span-2 rounded-xl border-2 border-[#A9ABAE] bg-white px-3 py-2 text-sm text-[#201E1E]"
                            placeholder="SKU"
                          />
                          <input
                            value={it.desc}
                            onChange={(e)=>setItem(i,{ desc:e.target.value })}
                            className="col-span-5 rounded-xl border-2 border-[#A9ABAE] bg-white px-3 py-2 text-sm text-[#201E1E]"
                            placeholder="Descripción"
                          />
                          <div className="col-span-1 flex items-center gap-1 justify-end">
                            <button type="button" onClick={()=>setItem(i,{ cant: Math.max(0, Number(it.cant||0)-1) })}
                              className="rounded-lg border-2 border-[#A9ABAE] px-2 py-1"><Minus className="h-3.5 w-3.5"/></button>
                            <input type="number" min={0} value={it.cant}
                              onChange={(e)=>setItem(i,{ cant:Number(e.target.value) })}
                              className="w-16 rounded-xl border-2 border-[#A9ABAE] bg-white px-2 py-1 text-right text-sm text-[#201E1E]"/>
                            <button type="button" onClick={()=>setItem(i,{ cant: Number(it.cant||0)+1 })}
                              className="rounded-lg border-2 border-[#A9ABAE] px-2 py-1"><Plus className="h-3.5 w-3.5"/></button>
                          </div>
                          <input type="number" min={0} value={it.precio}
                            onChange={(e)=>setItem(i,{ precio:Number(e.target.value) })}
                            className="col-span-2 rounded-xl border-2 border-[#A9ABAE] bg-white px-3 py-2 text-right text-sm text-[#201E1E]" placeholder="0.00"/>
                          <select value={it.iva} onChange={(e)=>setItem(i,{ iva:Number(e.target.value) })}
                            className="col-span-1 rounded-xl border-2 border-[#A9ABAE] bg-white px-2 py-2 text-right text-sm">
                            {ALICUOTAS.map((a)=><option key={a} value={a}>{a}%</option>)}
                          </select>
                          <div className="col-span-1 text-right text-sm text-[#201E1E]">{money(sub)}</div>
                          <button title="Quitar" onClick={()=>removeItem(i)}
                            className="col-span-12 justify-self-end mt-1 inline-flex items-center gap-1 rounded-xl border-2 border-[#A9ABAE] bg-white px-2 py-1 text-xs text-[#4E5A62] hover:border-[#005598]">
                            <Trash2 className="h-4 w-4" /> Quitar
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Descuento / Percepciones */}
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-[#4E5A62]">Descuento (%)</span>
                      <input type="number" min={0} max={100} value={form.descuentoPct}
                        onChange={(e)=>setForm(s=>({...s,descuentoPct:Number(e.target.value)}))}
                        className={inputBase}/>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[#4E5A62]">Percepciones (importe)</span>
                      <input type="number" min={0} value={form.percep}
                        onChange={(e)=>setForm(s=>({...s,percep:Number(e.target.value)}))}
                        className={inputBase}/>
                    </label>
                    <label className="mt-6 inline-flex items-center gap-2 text-sm text-[#4E5A62]">
                      <input type="checkbox" checked={form.descontarStock}
                        onChange={(e)=>setForm(s=>({...s,descontarStock:e.target.checked}))}/>
                      <span>Descontar stock por SKU al emitir</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Sticky Totales / Acciones */}
              <div className="sticky bottom-4 mt-3">
                <div className="rounded-3xl border-2 border-[#A9ABAE] bg-white/90 backdrop-blur px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
                  <div className="flex gap-4 text-sm">
                    <div>Neto: <strong className="text-[#201E1E]">{money(tot.neto)}</strong></div>
                    <div>IVA: <strong className="text-[#201E1E]">{money(tot.iva)}</strong></div>
                    <div>Percepciones: <strong className="text-[#201E1E]">{money(tot.percepciones)}</strong></div>
                    <div className="text-lg">TOTAL: <strong className="text-[#005598]">{money(tot.total)}</strong></div>
                  </div>
                  <div className="flex gap-2">
                    {form.tipo === "Presupuesto" && (
                      <button
                        onClick={()=>{
                          const data = {
                            numero: formatNumero(nextN),
                            tipo: form.tipo,
                            fecha: form.fecha,
                            sucursal: form.sucursal,
                            cliente: { nombre: form.cliente, cuit: form.cuit, condIva: form.condIva, tel: form.tel },
                            items: form.items,
                            descuentoPct: Number(form.descuentoPct||0),
                            percep: Number(form.percep||0),
                            totales: tot,
                          };
                          window.open(waPresupuestoLink(data), "_blank", "noopener,noreferrer");
                        }}
                        className="inline-flex items-center gap-2 rounded-xl border-2 border-[#A9ABAE] bg-white px-3 py-2 text-sm text-[#201E1E] hover:border-[#005598]"
                      >
                        <MessageSquare className="h-4 w-4" /> Compartir WhatsApp
                      </button>
                    )}
                    <button onClick={emitir}
                      className="inline-flex items-center gap-2 rounded-xl border-2 border-[#005598] bg-[#005598] px-4 py-2 text-white font-medium"
                      title="Ctrl+Enter">
                      <Receipt className="h-5 w-5" /> Emitir
                    </button>
                    <button
                      onClick={()=>{
                        // imprime vista previa del comprobante SIN incrementar numeración
                        const data = {
                          numero: formatNumero(nextN),
                          tipo: form.tipo,
                          fecha: form.fecha,
                          sucursal: form.sucursal,
                          cliente: { nombre: form.cliente, cuit: form.cuit, condIva: form.condIva },
                          items: form.items,
                          descuentoPct: Number(form.descuentoPct||0),
                          percep: Number(form.percep||0),
                          totales: tot,
                        };
                        printComprobanteView(data);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border-2 border-[#A9ABAE] bg-white px-4 py-2 text-[#201E1E] hover:border-[#005598]"
                      title="Ctrl+I"
                    >
                      <Printer className="h-5 w-5" /> Imprimir / PDF
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Registro y filtros */}
            <aside className="flex flex-col min-h-0">
              <div className="rounded-3xl border-2 border-[#A9ABAE] bg-white p-5 flex-1 min-h-0 overflow-auto">
                <h2 className="mb-3 text-lg font-bold text-[#005598]">Registro de comprobantes</h2>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#005598]/70" />
                    <input
                      value={q}
                      onChange={(e)=>setQ(e.target.value)}
                      placeholder="Buscar por número, cliente o CUIT…"
                      className="w-64 rounded-2xl border-2 border-[#A9ABAE] bg-white pl-10 pr-3 py-2 text-sm text-[#201E1E] placeholder:text-[#4E5A62]"
                    />
                  </div>
                  <select value={tipoF} onChange={(e)=>setTipoF(e.target.value)} className="rounded-2xl border-2 border-[#A9ABAE] bg-white px-3 py-2 text-sm">
                    <option value="Todos">Todos</option>
                    {TIPOS.map((t)=><option key={t} value={t}>{t}</option>)}
                  </select>
                  <select value={sucF} onChange={(e)=>setSucF(e.target.value)} className="rounded-2xl border-2 border-[#A9ABAE] bg-white px-3 py-2 text-sm">
                    <option value="Todas">Todas</option>
                    {SUCURSALES.map((s)=><option key={s} value={s}>{s}</option>)}
                  </select>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-[#4E5A62]">Desde</span>
                    <input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} className="rounded-2xl border-2 border-[#A9ABAE] bg-white px-2 py-2"/>
                    <span className="text-[#4E5A62]">Hasta</span>
                    <input type="date" value={to} onChange={(e)=>setTo(e.target.value)} className="rounded-2xl border-2 border-[#A9ABAE] bg-white px-2 py-2"/>
                  </div>
                  <button onClick={()=>exportCSV(regRows)} className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#A9ABAE] bg-white px-3 py-2 text-sm hover:border-[#005598]">
                    <FileDown className="h-4 w-4" /> Exportar
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 pr-1">
                  {regRows.length===0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-[#A9ABAE] bg-white p-8 text-center text-[#4E5A62]">
                      No hay comprobantes con esos filtros.
                    </div>
                  ) : regRows.map((r)=>(
                    <div key={r.id} className="rounded-2xl border-2 border-[#A9ABAE] bg-[#FDFDFD] p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#005598]">
                            {r.tipo} <span className="text-[#005598]/70">· {r.numero}</span>
                          </p>
                          <p className="text-sm text-[#4E5A62]">
                            {r.cliente?.nombre || "—"} {r.cliente?.cuit ? `· CUIT ${r.cliente.cuit}` : ""}
                          </p>
                          <p className="text-xs text-[#4E5A62]">{r.sucursal} · {r.fecha} · Ítems: {r.items?.length || 0}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-xs text-[#4E5A62]">Total</p>
                          <p className="text-base font-semibold text-[#201E1E]">{money(r.totales?.total || 0)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </section>
        </div>
      </main>

      <footer className="h-5 w-full bg-[#005598]" />
    </div>
  );
}
