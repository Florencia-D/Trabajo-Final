import React from "react";
import { useParams } from "react-router-dom";
import ResetContraseña from "../components/ResetContraseña";

export default function ResetPasswordPage() {
  const { token } = useParams();

  return (
    <ResetContraseña token={token} onClose={() => {}} />
  );
}
