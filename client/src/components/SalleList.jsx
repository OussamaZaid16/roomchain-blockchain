import React, { useState, useEffect } from "react";
import { useWeb3 } from "../context/Web3Context";

const SalleList = ({ onSelectSalle, selectedSalleId }) => {
  const { reservationContract } = useWeb3();
  const [salles, setSalles]     = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    const fetchSalles = async () => {
      try {
        const result = await reservationContract.methods.getSalles().call();
        setSalles(result);
      } catch (err) {
        console.error("Erreur chargement salles:", err);
      } finally {
        setLoading(false);
      }
    };
    if (reservationContract) fetchSalles();
  }, [reservationContract]);

  if (loading) return <p className="loading-text">Chargement des salles...</p>;

  return (
    <div className="salle-grid">
      {salles.length === 0 ? (
        <p className="empty-text">Aucune salle disponible.</p>
      ) : (
        salles.map((salle) => (
          <div
            key={salle.id}
            className={`salle-card ${selectedSalleId === salle.id ? "selected" : ""}`}
            onClick={() => onSelectSalle(salle)}
          >
            <div className="salle-body">
              <div className="salle-header-row">
                <h3 className="salle-nom">🚪 {salle.nom}</h3>
                {selectedSalleId === salle.id && (
                  <span className="salle-selected-badge">✓</span>
                )}
              </div>

              <div className="salle-meta">
                <div className="salle-meta-item">
                  <span className="salle-meta-icon">👥</span>
                  <span>{salle.capacite} personnes</span>
                </div>
                {salle.localisation && (
                  <div className="salle-meta-item">
                    <span className="salle-meta-icon">📍</span>
                    <span>{salle.localisation}</span>
                  </div>
                )}
              </div>

              {salle.equipements && (
                <div className="salle-equipements">
                  {salle.equipements.split(",").map((eq, i) => (
                    <span key={i} className="equip-tag">{eq.trim()}</span>
                  ))}
                </div>
              )}

              <div style={{ marginTop: "14px" }}>
                <span className="badge-dispo">Disponible</span>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default SalleList;