import { Link } from "react-router-dom";

export default function ModuleTile({ icon:Icon, title, to, kpis=[] }) {
  return (
    <Link
      to={to}
      className="group rounded-3xl border border-white/12 bg-white/6 backdrop-blur-xl p-6
                 hover:border-white/30 hover:bg-white/10 transition block">
      <div className="grid place-items-center">
        <div className="grid h-24 w-24 place-items-center rounded-2xl bg-white/85 text-[#0A7CCE] ring-1 ring-black/5">
          <Icon className="h-12 w-12" strokeWidth={2.2}/>
        </div>
        <h3 className="mt-3 text-xl font-extrabold text-white/95">{title}</h3>
      </div>
      {!!kpis.length && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {kpis.map(({label,value})=>(
            <span key={label} className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white/90">
              <span className="text-[#FF8661] font-medium">{label}:</span>{value}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
