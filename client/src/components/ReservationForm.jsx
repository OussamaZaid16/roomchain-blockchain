import React, { useState, useEffect } from "react";
import { useWeb3 } from "../context/Web3Context";
import PaymasterABI from "../contracts/Paymaster.json";

const ReservationForm = ({ salle, onSuccess }) => {
  const { reservationContract, account, web3 } = useWeb3();
  const [dateDebut, setDateDebut]             = useState("");
  const [dateFin, setDateFin]                 = useState("");
  const [loading, setLoading]                 = useState(false);
  const [message, setMessage]                 = useState(null);

  // ── Paymaster ──
  const [paymasterContract, setPaymasterContract] = useState(null);
  const [paymasterInfos, setPaymasterInfos]       = useState(null);
  const [usePaymasterMode, setUsePaymasterMode]   = useState(false);

  // Initialiser le Paymaster
  useEffect(() => {
    const initPaymaster = async () => {
      if (!web3) return;
      try {
        const networkId = await web3.eth.net.getId();
        const data = PaymasterABI.networks[networkId];
        if (!data) return;
        const instance = new web3.eth.Contract(PaymasterABI.abi, data.address);
        setPaymasterContract(instance);

        // Récupérer les infos
        const infos = await instance.methods.getInfos().call();
        const peutSponsroriser = account
          ? await instance.methods.peutSponsroriser(account).call()
          : false;

        setPaymasterInfos({
          balance:         web3.utils.fromWei(infos.balance, "ether"),
          txSponsorisees:  infos.txSponsorisees,
          peutSponsroriser,
        });
      } catch (err) {
        console.error("Paymaster non disponible:", err);
      }
    };
    initPaymaster();
  }, [web3, account]);

  const handleReserver = async (e) => {
    e.preventDefault();
    setMessage(null);

    if (!dateDebut || !dateFin) {
      setMessage({ type: "error", text: "Veuillez remplir les deux dates." });
      return;
    }

    const debutTs = Math.floor(new Date(dateDebut).getTime() / 1000);
    const finTs   = Math.floor(new Date(dateFin).getTime() / 1000);

    if (finTs <= debutTs) {
      setMessage({ type: "error", text: "La date de fin doit être après le début." });
      return;
    }

    try {
      setLoading(true);

      // Vérifier la disponibilité
      const dispo = await reservationContract.methods
        .estDisponible(salle.id, debutTs, finTs)
        .call();

      if (!dispo) {
        setMessage({ type: "error", text: "❌ Ce créneau est déjà réservé !" });
        setLoading(false);
        return;
      }

      // Réserver via Paymaster ou directement
      if (usePaymasterMode && paymasterContract) {
        await paymasterContract.methods
          .sponsoriserReservation(salle.id, debutTs, finTs)
          .send({ from: account, gas: 400000 });
        setMessage({
          type: "success",
          text: "✅ Réservation confirmée via Paymaster — Gas offert !"
        });
      } else {
        await reservationContract.methods
          .reserverSalle(salle.id, debutTs, finTs)
          .send({ from: account, gas: 300000 });
        setMessage({
          type: "success",
          text: "✅ Réservation confirmée sur la blockchain !"
        });
      }

      setDateDebut("");
      setDateFin("");
      if (onSuccess) onSuccess();

    } catch (err) {
      console.error("Erreur réservation:", err);
      setMessage({ type: "error", text: "❌ Échec de la transaction. Vérifiez MetaMask." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reservation-form-card">
      <h3>Réserver : {salle.nom}</h3>
      <p className="salle-capacite">
        👥 {salle.capacite} personnes
        {salle.localisation ? ` · 📍 ${salle.localisation}` : ""}
      </p>

      <form onSubmit={handleReserver}>

        <div className="form-group">
          <label>Date et heure de début</label>
          <input
            type="datetime-local"
            value={dateDebut}
            onChange={(e) => setDateDebut(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Date et heure de fin</label>
          <input
            type="datetime-local"
            value={dateFin}
            onChange={(e) => setDateFin(e.target.value)}
            required
          />
        </div>

        {/* ── Toggle Paymaster ── */}
        {paymasterInfos?.peutSponsroriser && (
          <div className="paymaster-toggle">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={usePaymasterMode}
                onChange={(e) => setUsePaymasterMode(e.target.checked)}
              />
              <span className="toggle-text">
                ⚡ Utiliser le Paymaster
                <span className="toggle-hint">Gas payé automatiquement</span>
              </span>
            </label>
            <div className="paymaster-balance">
              💰 {parseFloat(paymasterInfos.balance).toFixed(4)} ETH
            </div>
          </div>
        )}

        {message && (
          <div className={`alert alert-${message.type}`}>{message.text}</div>
        )}

        <button type="submit" className="btn-reserver" disabled={loading}>
          {loading
            ? "Transaction en cours..."
            : usePaymasterMode
            ? "⚡ Réserver via Paymaster"
            : "Confirmer la réservation"
          }
        </button>

      </form>
    </div>
  );
};

export default ReservationForm;