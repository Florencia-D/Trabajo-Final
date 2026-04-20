import './App.css';
import React, { useState, useContext } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout";

import Home from "./pages/Home";
import Productos from "./pages/Productos";
import Serviciotec from "./pages/Serviciotec";
import Asesoramiento from "./pages/Asesoramiento";
import Contacto from "./pages/Contacto";
import QuienesSomos from "./pages/QuienesSomos";
import Register from "./pages/Register";
import Cart from "./pages/Cart";
import ProductDetail from "./pages/ProductDetail";
import SplashScreen from "./components/SplashScreen";
import BotonWp from "./components/BotonWp";
import BotonCart from "./components/BotonCart";
import PrivateRoute from './components/PrivateRoute';
import HomeDashboard from "./pages/HomeDashboard"; // dashboard admin

// Componentes del dashboard
import SeguimientoPage from "./pages/Seguimiento.jsx";
import StockPage from "./pages/Stock.jsx";
import FacturacionPage from "./pages/Facturacion.jsx";
import ServicioTecnicoPage from "./pages/Servicio_tecnico.jsx";
import AuditoriaPage from "./pages/Auditoria.jsx";

// Componentes de Mesa de Entrada
import MesaEntradaLanding from "./pages/MesaEntrada/Landing.jsx";
import MesaEntradaIngreso from "./pages/MesaEntrada/Ingreso.jsx";
import MesaEntradaEntrega from "./pages/MesaEntrada/Entrega.jsx";
import MesaEntradaRegistro from "./pages/MesaEntrada/Registro.jsx";

// Contexto y modales
import { AuthProvider, AuthContext } from "./context/AuthContext";
import RecuperoContraseña from "./components/RecuperoContraseña";
import ResetContraseña from "./components/ResetContraseña";



import RoleRedirect from "./components/RoleRedirect.jsx"

function AppContent() {
  const { showRecupero, closeRecuperoModal, showReset, closeResetModal, resetToken } = useContext(AuthContext);
  const [showSplash, setShowSplash] = useState(true);

  return (
    <>
      {showSplash ? (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      ) : (
        <Router>
          <Routes>
            {/* Rutas públicas */}
            <Route path="/" element={<Home />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/servicioTec" element={<Serviciotec />} />
            <Route path="/asesoramiento" element={<Asesoramiento />} />
            <Route path="/contacto" element={<Contacto />} />
            <Route path="/quienesSomos" element={<QuienesSomos />} />
            <Route path="/registro" element={<Register />} />
            <Route path="/producto/:id" element={<ProductDetail />} />
            <Route path="/cart" element={<Cart />} />
          
           <Route path="/reset-password/:token" element={<ResetContraseña onClose={() => {}} />}/>

            
            {/* Dashboard admin */}
            <Route
              path="/home-dashboard"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <HomeDashboard />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/home-dashboard/seguimiento"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <SeguimientoPage />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/home-dashboard/stock"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <StockPage />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/home-dashboard/facturacion"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <FacturacionPage />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/home-dashboard/servicio-tecnico"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <ServicioTecnicoPage />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/home-dashboard/auditoria"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <AuditoriaPage />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />

            {/* Mesa de entrada */}
            <Route
              path="/home-dashboard/mesa-entrada"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <MesaEntradaLanding />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/home-dashboard/mesa-entrada/ingreso"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <MesaEntradaIngreso />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/home-dashboard/mesa-entrada/entrega"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <MesaEntradaEntrega />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/home-dashboard/mesa-entrada/registro"
              element={
                <PrivateRoute roleRequired="admin">
                  <DashboardLayout>
                    <MesaEntradaRegistro />
                  </DashboardLayout>
                </PrivateRoute>
              }
            />

            {/* Redirección por defecto */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          {/* Botones flotantes */}
          <BotonWp />
          <BotonCart />

          {/* Modales globales */}
          {showRecupero && <RecuperoContraseña onClose={closeRecuperoModal} />}
          {showReset && <ResetContraseña token={resetToken} onClose={closeResetModal} />}
        </Router>
      )}
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
