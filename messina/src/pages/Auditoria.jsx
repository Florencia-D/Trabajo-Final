
import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft, History, Search, Filter, FileDown, ShieldAlert,
  User, Clock, ChevronDown, ChevronUp, Eye, EyeOff,
  CheckCircle2, XCircle, RotateCcw, Trash2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/* ===== Store / Catálogos ===== */
const STORE_AUD = "aud:events";
const MODULOS = ["Home","Mesa de entrada","Servicio técnico","Stock","Seguimiento","Facturación","Auditoría","Usuarios","Sistema"];
const ACCIONES = ["CREAR","EDITAR","ELIMINAR","MOVIMIENTO","TRANSFERIR","AJUSTE","EMITIR","LOGIN","LOGOUT","PERMISO_DENEGADO","INTERVENCION","DIAGNOSTICO"];
const SEVERIDAD = ["info","warning","error"];
const RESULTADO = ["OK","DENEGADO"];

function iso(minFromNow = 0){
  const d = new Date(Date.now()+minFromNow*60*1000);
  const p = n => String(n).padStart(2,"0");
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const SEED = [
  { id:"AUD-001", ts:iso(-60), modulo:"Stock", accion:"AJUSTE", usuario:"marcos", resultado:"OK", severidad:"info", entidad:"SKU", entidadId:"H-715@Casa Central", resumen:"Ajuste +5 unidades", diff:[{campo:"stock", antes:3, despues:8}], meta:{motivo:"+5 rápido", sku:"H-715", sucursal:"Casa Central"}, revisado:false },
  { id:"AUD-002", ts:iso(-30), modulo:"Servicio técnico", accion:"INTERVENCION", usuario:"sofia", resultado:"OK", severidad:"info", entidad:"OT", entidadId:"OT-00231", resumen:"Cambio de fusor · 1.5h", diff:[{campo:"estado", antes:"En diagnóstico", despues:"En reparación"},{campo:"horas", antes:2, despues:3.5}], meta:{tecnico:"Sofía", horas:1.5}, revisado:false },
  { id:"AUD-003", ts:iso(-10), modulo:"Facturación", accion:"EMITIR", usuario:"admin", resultado:"OK", severidad:"info", entidad:"Comprobante", entidadId:"0001-00000023", resumen:"Factura B · $ 152.340", diff:[], meta:{tipo:"Factura B", total:152340}, revisado:false },
  { id:"AUD-004", ts:iso(-5), modulo:"Sistema", accion:"PERMISO_DENEGADO", usuario:"invited", resultado:"DENEGADO", severidad:"warning", entidad:"Ruta", entidadId:"/auditoria", resumen:"Acceso denegado", diff:[], meta:{ip:"10.0.0.42"}, revisado:false },
];

function useAuditStore(){
  const [events, setEvents] = useState([]);
  useEffect(()=>{
    try{
      const raw = localStorage.getItem(STORE_AUD);
      setEvents(raw ? JSON.parse(raw) : SEED);
    }catch{ setEvents(SEED); }
  },[]);
  useEffect(()=>{
    try{ localStorage.setItem(STORE_AUD, JSON.stringify(events)); }catch{ /* empty */ }
  },[events]);
  return [events, setEvents];
}

export function emitAudit(ev){
  try{
    const raw = localStorage.getItem(STORE_AUD);
    const list = raw ? JSON.parse(raw) : [];
    const e = {
      id: ev.id || `AUD-${Date.now()}`, ts: ev.ts || iso(),
      modulo: ev.modulo || "Sistema", accion: ev.accion || "CREAR",
      usuario: ev.usuario || "(desconocido)", resultado: ev.resultado || "OK",
      severidad: ev.severidad || "info", entidad: ev.entidad || "", entidadId: ev.entidadId || "",
      resumen: ev.resumen || "", diff: Array.isArray(ev.diff)?ev.diff:[], meta: ev.meta || {}, revisado:false
    };
    localStorage.setItem(STORE_AUD, JSON.stringify([e, ...list].slice(0,5000)));
    return e.id;
  }catch{ return null; }
}

function exportCSV(rows, filename="auditoria.csv"){
  const headers=["ts","modulo","accion","usuario","resultado","severidad","entidad","entidadId","resumen"];
  const body = rows.map(r => headers.map(h => String(r[h] ?? "").replaceAll(";", ",")).join(";"));
  const csv=[headers.join(";"),...body].join("\n");
  const blob = new Blob([csv],{type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href=url; a.download=filename; a.click();
  URL.revokeObjectURL(url);
}

/* =================== Página =================== */
export default function Auditoria(){
  const [events, setEvents] = useAuditStore();

  // filtros
  const [q,setQ] = useState("");
  const [mod,setMod] = useState("Todos");
  const [acc,setAcc] = useState("Todas");
  const [usr,setUsr] = useState("Todos");
  const [sev,setSev] = useState("Todas");
  const [res,setRes] = useState("Todos");
  const [from,setFrom] = useState("");
  const [to,setTo] = useState("");

  // paginación
  const [page,setPage] = useState(1);
  const PAGE_SIZE = 12;

  const usuarios = useMemo(()=> Array.from(new Set(events.map(e=>e.usuario))), [events]);

  const rowsAll = useMemo(()=>{
    const s = q.trim().toLowerCase();
    const dFrom = from ? new Date(from) : null;
    const dTo = to ? new Date(to) : null;
    return events
      .filter(r => !s ? true : [r.ts,r.modulo,r.accion,r.usuario,r.resumen,r.entidadId].join(" ").toLowerCase().includes(s))
      .filter(r => mod==="Todos" ? true : r.modulo===mod)
      .filter(r => acc==="Todas" ? true : r.accion===acc)
      .filter(r => usr==="Todos" ? true : r.usuario===usr)
      .filter(r => sev==="Todas" ? true : r.severidad===sev)
      .filter(r => res==="Todos" ? true : r.resultado===res)
      .filter(r => !from ? true : new Date(r.ts)>=dFrom)
      .filter(r => !to ? true : new Date(r.ts)<=dTo)
      .sort((a,b)=> a.ts < b.ts ? 1 : -1);
  },[events,q,mod,acc,usr,sev,res,from,to]);

  const total = rowsAll.length;
  const maxPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows = useMemo(()=>{
    const start = (page-1)*PAGE_SIZE;
    return rowsAll.slice(start, start+PAGE_SIZE);
  },[rowsAll,page]);

  useEffect(()=> setPage(1), [q,mod,acc,usr,sev,res,from,to]);

  const kpi = useMemo(()=>{
    const today = new Date();
    const d0 = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const last24 = Date.now() - 24*3600*1000;
    const hoy = events.filter(e => new Date(e.ts) >= d0).length;
    const h24 = events.filter(e => new Date(e.ts).getTime() >= last24).length;
    const den = events.filter(e => e.resultado==="DENEGADO").length;
    const mods = new Set(events.map(e => e.modulo)).size;
    return {hoy,h24,den,mods};
  },[events]);

  return (
    <div className="min-h-dvh w-full body-dash">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="card px-4 py-4 flex items-center justify-between bg-surface text-textc border-borderc shadow-soft">
          <h1 className="text-xl md:text-2xl font-bold text-primary">Auditoría</h1>
          <a
            href="#/"
            className="hidden sm:inline-flex items-center gap-2 rounded-xl border-2 border-borderc px-3 py-2 text-sm text-textc hover:bg-white/5"
          >
            <ChevronLeft className="h-4 w-4" /> Volver
          </a>
        </div>

        {/* KPIs */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Eventos hoy", value: kpi.hoy, Icon: History },
            { label: "Últimas 24h", value: kpi.h24, Icon: Clock },
            { label: "Denegados", value: kpi.den, Icon: ShieldAlert },
            { label: "Módulos activos", value: kpi.mods, Icon: Filter },
          ].map(({ label, value, Icon }) => (
            <motion.div key={label} whileHover={{ y: -2 }} className="card p-4 bg-surface border-borderc text-textc shadow-soft">
              <div className="p-3 rounded-2xl bg-white/5 border border-borderc">
                <Icon className="h-6 w-6 text-primary" />
              </div>
              <div className="ml-3">
                <p className="text-xs uppercase tracking-wide text-mutedc">{label}</p>
                <p className="text-xl font-semibold">{value}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Filtros */}
        <div className="card mt-6 p-4 bg-surface border-borderc text-textc">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-mutedc" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar en resumen, módulo, acción, usuario…"
                className="input pl-10 w-80 bg-white/5 border-borderc text-textc placeholder:text-mutedc"
              />
            </div>

            <select value={mod} onChange={(e) => setMod(e.target.value)} className="input bg-white/5 border-borderc text-textc">
              <option value="Todos">Todos los módulos</option>
              {MODULOS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>

            <select value={acc} onChange={(e) => setAcc(e.target.value)} className="input bg-white/5 border-borderc text-textc">
              <option value="Todas">Todas las acciones</option>
              {ACCIONES.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>

            <select value={usr} onChange={(e) => setUsr(e.target.value)} className="input bg-white/5 border-borderc text-textc">
              <option value="Todos">Todos los usuarios</option>
              {usuarios.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>

            <select value={sev} onChange={(e) => setSev(e.target.value)} className="input bg-white/5 border-borderc text-textc">
              <option value="Todas">Severidad</option>
              {SEVERIDAD.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            <select value={res} onChange={(e) => setRes(e.target.value)} className="input bg-white/5 border-borderc text-textc">
              <option value="Todos">Resultado</option>
              {RESULTADO.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>

            <div className="flex items-center gap-2 text-sm text-mutedc ml-auto">
              <span>Desde</span>
              <input type="date" value={from} onChange={(e)=>setFrom(e.target.value)} className="input w-40 bg-white/5 border-borderc text-textc"/>
              <span>Hasta</span>
              <input type="date" value={to} onChange={(e)=>setTo(e.target.value)} className="input w-40 bg-white/5 border-borderc text-textc"/>
              <button onClick={()=>exportCSV(rowsAll)} className="btn-primary"> <FileDown className="h-4 w-4" /> Exportar</button>
              <button onClick={()=>limpiarAntiguos(90)} className="input hover:bg-white/10"> <Trash2 className="h-4 w-4 inline mr-1" /> Limpiar &lt; 90 días</button>
            </div>
          </div>
        </div>

        {/* Lista */}
        <div className="mt-6 grid grid-cols-1 gap-4">
          {rows.length === 0 ? (
            <div className="card border-dashed p-10 text-center text-mutedc bg-surface border-borderc">
              No hay eventos con los filtros actuales.
            </div>
          ) : (
            rows.map((e) => (
              <AuditRow
                key={e.id}
                e={e}
                onRevisado={(id,v)=>setEvents(prev=>prev.map(x=>x.id===id?{...x,revisado:v}:x))}
                onEliminar={(id)=>{ if(confirm("¿Eliminar este evento de auditoría?")) setEvents(prev=>prev.filter(x=>x.id!==id)); }}
              />
            ))
          )}
        </div>

        {/* Paginación */}
        <div className="mt-6 card p-4 flex items-center justify-between text-sm bg-surface border-borderc text-mutedc">
          <div>
            Mostrando <strong className="text-textc">{total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)}</strong> de <strong className="text-textc">{total}</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="input py-1 disabled:opacity-50 bg-white/5 border-borderc text-textc"
            >
              Anterior
            </button>
            <span>
              Página <strong className="text-textc">{page}</strong> / {maxPage}
            </span>
            <button
              disabled={page >= maxPage}
              onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
              className="input py-1 disabled:opacity-50 bg-white/5 border-borderc text-textc"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============ Row ============ */
function AuditRow({ e, onRevisado, onEliminar }){
  const [open,setOpen] = useState(false);
  const [showMeta,setShowMeta] = useState(false);

  return (
    <motion.div whileHover={{ y:-2 }} className={`card p-4 bg-surface border ${e.revisado ? "border-borderc" : "border-primary/40"} text-textc`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl border border-borderc bg-white/5">
              <History className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-primary">{e.modulo} · {e.accion}</p>
              <p className="truncate text-sm text-mutedc">{e.resumen || "(sin detalle)"}</p>
              <p className="text-xs text-mutedc">
                <span className="inline-flex items-center gap-1 mr-3"><Clock className="h-3.5 w-3.5" /> {e.ts}</span>
                <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" /> {e.usuario}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <span className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs ${e.resultado==="OK" ? "border-borderc text-mutedc" : "border-red-500 text-red-400"}`}>
            {e.resultado==="OK" ? <CheckCircle2 className="h-3.5 w-3.5"/> : <XCircle className="h-3.5 w-3.5"/>}
            {e.resultado}
          </span>
          <div className="text-[11px] mt-1 capitalize text-mutedc">{e.severidad}</div>
        </div>
      </div>

      {(e.entidad || e.entidadId) && (
        <div className="mt-2 flex flex-wrap gap-2">
          {e.entidad && <span className="rounded-full border border-borderc px-3 py-1 text-[11px] text-mutedc">{e.entidad}</span>}
          {e.entidadId && <span className="rounded-full border border-borderc px-3 py-1 text-[11px] text-mutedc">{e.entidadId}</span>}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button onClick={()=>setOpen(v=>!v)} className="input bg-white/5 border-borderc text-textc py-1 hover:bg-white/10">
          {open ? <ChevronUp className="h-3.5 w-3.5 inline mr-1" /> : <ChevronDown className="h-3.5 w-3.5 inline mr-1" />} Detalle
        </button>
        <button onClick={()=>setShowMeta(v=>!v)} className="input bg-white/5 border-borderc text-textc py-1 hover:bg-white/10">
          {showMeta ? <EyeOff className="h-3.5 w-3.5 inline mr-1" /> : <Eye className="h-3.5 w-3.5 inline mr-1" />} Metadata
        </button>
        <button disabled className="input bg-white/5 border-borderc text-textc py-1 opacity-60 cursor-not-allowed">
          <RotateCcw className="h-3.5 w-3.5 inline mr-1" /> Revertir
        </button>
        <button onClick={()=>onRevisado(e.id, !e.revisado)} className={e.revisado ? "btn-primary" : "input bg-white/5 border-borderc text-textc py-1 hover:bg-white/10"}>
          {e.revisado ? "Revisado" : "Marcar revisado"}
        </button>
        <button onClick={()=>onEliminar(e.id)} className="ml-auto input bg-white/5 border-borderc text-textc py-1 hover:bg-white/10">
          <Trash2 className="h-3.5 w-3.5 inline mr-1" /> Eliminar
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden">
            <div className="card mt-3 p-3 bg-surface border-borderc">
              <p className="mb-2 text-sm font-bold text-primary">Cambios</p>
              {!e.diff || e.diff.length===0 ? (
                <p className="text-sm text-mutedc">Sin diferencias registradas.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                  <div className="font-semibold text-mutedc">Campo</div>
                  <div className="font-semibold text-mutedc">Antes</div>
                  <div className="font-semibold text-mutedc">Después</div>
                  {e.diff.map((d,i)=>(
                    <React.Fragment key={i}>
                      <div className="truncate">{d.campo}</div>
                      <div className="truncate">{String(d.antes)}</div>
                      <div className="truncate">{String(d.despues)}</div>
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showMeta && (
          <motion.pre initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0}} className="card mt-3 p-3 max-h-60 overflow-auto bg-surface border-borderc text-xs">
{JSON.stringify(e.meta ?? {}, null, 2)}
          </motion.pre>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* helper */
function limpiarAntiguos(dias = 90){
  const lim = Date.now() - dias*24*3600*1000;
  try{
    const raw = localStorage.getItem(STORE_AUD);
    const list = raw ? JSON.parse(raw) : [];
    const out = list.filter(e => new Date(e.ts).getTime() >= lim);
    localStorage.setItem(STORE_AUD, JSON.stringify(out));
    // no hacemos setState acá porque la usamos desde el componente con setEvents
  }catch{ /* empty */ }
}
