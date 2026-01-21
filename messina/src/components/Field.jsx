import React, { useId } from "react";

export default function Field({ label, hint, error, children, className = "" }) {
  const uid = useId();
  return (
    <div className={`space-y-1 ${className}`}>
      {label && <label htmlFor={uid} className="text-sm font-semibold text-primary">{label}</label>}
      {React.isValidElement(children) ? React.cloneElement(children, { id: children.props.id ?? uid }) : children}
      <div className="flex items-center justify-between">
        {hint ? <span className="text-xs text-mutedc">{hint}</span> : <span />}
        {error && <span className="text-xs text-red-500">{error}</span>}
      </div>
    </div>
  );
}
