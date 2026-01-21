import { Link } from "react-router-dom";
export default function QuickActions({ actions=[] }) {
  return (
    <div>
      <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-white/70">
        Atajos rápidos
      </h4>
      <div className="flex flex-wrap gap-3">
        {actions.map(a=>(
          <Link key={a.to} to={a.to}
            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white/90 hover:border-white/40">
            {a.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
