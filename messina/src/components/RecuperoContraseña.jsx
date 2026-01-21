import React, { useState } from "react";
import "../css/Login.css";

const RecuperoContraseña = ({ onClose }) => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!email.trim()) {
      setError("Debes ingresar un email");
      return;
    }

    try {
      const response = await fetch("http://localhost:8000/api/auth/forgot-password", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ Email: email })
});


      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "No se pudo enviar el correo.");
        return;
      }

      setMessage("📨 Se ha enviado un enlace de recuperación a tu correo.");
    } catch (err) {
      console.error(err);
      setError("Error en el servidor. Intenta más tarde.");
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ background: "transparent", boxShadow: "none" }}
      >
        <button className="close-modal-btn" onClick={onClose}>
          ✖
        </button>

        <div className="container">
          <div className="heading">Recuperar Contraseña</div>

          <form className="form" onSubmit={handleSubmit}>
            <input
              required
              className="input"
              type="email"
              placeholder="Ingresa tu email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            {message && <p className="success-message">{message}</p>}
            {error && <p className="error-message">{error}</p>}

            <button className="login-button" type="submit">
              Enviar enlace
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RecuperoContraseña;
