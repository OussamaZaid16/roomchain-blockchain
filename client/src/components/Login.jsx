import React from "react";
import { useWeb3 } from "../context/Web3Context";

const Login = () => {
  const { connectWallet, loading } = useWeb3();

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-icon">🏛️</div>
        <h1>Plateforme de Réservation</h1>
        <p className="login-subtitle">
          Système décentralisé de réservation de salles
        </p>

        <div className="login-info">
          <p>
            Seuls les utilisateurs enregistrés par l'administrateur
            peuvent accéder à la plateforme.
          </p>
          <p>Connectez votre portefeuille MetaMask pour continuer.</p>
        </div>

        <button
          className="btn-connect"
          onClick={connectWallet}
          disabled={loading}
        >
          {loading ? "Connexion en cours..." : "🦊 Connecter MetaMask"}
        </button>
      </div>
    </div>
  );
};

export default Login;