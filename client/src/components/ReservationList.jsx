import React, { useState, useEffect, useCallback } from "react";
import { useWeb3 } from "../context/Web3Context";

const ReservationList = ({ refresh }) => {
  const { reservationContract, account } = useWeb3();
  const [reservations, setReservations] = useState([]);
  const [salles, setSalles] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const resResult = await reservationContract.methods.getReservations().call();
      const sallesResult = await reservationContract.methods.getSalles().call();

      // Crée un dictionnaire id → salle pour affichage rapide
      const sallesMap = {};
      sallesResult.forEach((s) => { sallesMap[s.id] = s.nom; });

      setSalles(sallesMap);
      // Filtre uniquement les réservations actives
      setReservations(resResult.filter((r) => r.active));
    } catch (err) {
      console.error("Erreur chargement réservations:", err);
    } finally {
      setLoading(false);
    }
  }, [reservationContract]);

  useEffect(() => {
    if (reservationContract) fetchData();
  }, [reservationContract, refresh, fetchData]);

  const handleAnnuler = async (id) => {
    try {
      await reservationContract.methods
        .annulerReservation(id)
        .send({ from: account, gas: 200000 });
      fetchData();
    } catch (err) {
      console.error("Erreur annulation:", err);
    }
  };

  const formatDate = (timestamp) => {
    return new Date(Number(timestamp) * 1000).toLocaleString("fr-FR");
  };

  if (loading) return <p className="loading-text">Chargement des réservations...</p>;

  return (
    <div className="reservation-list">
      {reservations.length === 0 ? (
        <p className="empty-text">Aucune réservation active.</p>
      ) : (
        reservations.map((r) => (
          <div key={r.id} className="reservation-item">
            <div className="reservation-info">
              <span className="reservation-salle">🚪 {salles[r.salleId] || `Salle #${r.salleId}`}</span>
              <span className="reservation-user">👤 {r.userId}</span>
              <span className="reservation-dates">
                📅 {formatDate(r.dateDebut)} → {formatDate(r.dateFin)}
              </span>
            </div>
            {r.reservePar.toLowerCase() === account.toLowerCase() && (
              <button
                className="btn-annuler"
                onClick={() => handleAnnuler(r.id)}
              >
                Annuler
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
};

export default ReservationList;