// src/App.jsx
import React from "react";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";

// Páginas principales
import HomeDashboard from "./Home.jsx";
import SeguimientoPage from "./Seguimiento.jsx";
import StockPage from "./Stock.jsx";
import FacturacionPage from "./Facturacion.jsx";
import ServicioTecnicoPage from "./Servicio_tecnico.jsx";
import AuditoriaPage from "./Auditoria.jsx";

// Mesa de entrada y salida
import MesaEntradaLanding from "./MesaEntrada/Landing.jsx";
import MesaEntradaIngreso from "./MesaEntrada/Ingreso.jsx";
import MesaEntradaEntrega from "./MesaEntrada/Entrega.jsx";
import MesaEntradaRegistro from "./MesaEntrada/Registro.jsx";

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/homeDashboard" element={<HomeDashboard />} />

        {/* Mesa de entrada y salida */}
        <Route path="/mesa-entrada" element={<MesaEntradaLanding />} />
        <Route path="/mesa-entrada/ingreso" element={<MesaEntradaIngreso />} />
        <Route path="/mesa-entrada/entrega" element={<MesaEntradaEntrega />} />
        <Route path="/mesa-entrada/registro" element={<MesaEntradaRegistro />} />

        {/* Otras secciones */}
        <Route path="/seguimiento" element={<SeguimientoPage />} />
        <Route path="/stock" element={<StockPage />} />
        <Route path="/facturacion" element={<FacturacionPage />} />
        <Route path="/servicio-tecnico" element={<ServicioTecnicoPage />} />
        <Route path="/auditoria" element={<AuditoriaPage />} />
        localStorage.setItem("ui:sidebar-collapsed", "1");

        {/* 404 -> redirige al Home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
