// src/components/KPIStat.jsx
import React from "react";

export default function KPIStat({ label, value, icon: Icon, helper }) {
  return (
    <div className="rounded-2xl bg-white/5 border border-white/10 p-4 shadow-lg shadow-black/30 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-white/60 uppercase">
            {label}
          </p>
          <p className="mt-1 text-2xl font-semibold text-white">{value}</p>
          {helper && (
            <p className="mt-1 text-xs text-white/50">
              {helper}
            </p>
          )}
        </div>

        {/* ⬇️ solo renderiza el icono si viene */}
        {Icon && (
          <div className="shrink-0 rounded-full bg-white/10 p-3">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
