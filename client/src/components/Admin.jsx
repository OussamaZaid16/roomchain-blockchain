import React, { useState, useEffect, useCallback } from "react";
import { useWeb3 } from "../context/Web3Context";

const Admin = ({ defaultSection = "users" }) => {
  const { accesContract, reservationContract, account, web3 } = useWeb3();
  const [isAdmin, setIsAdmin]             = useState(false);
  const [activeSection, setActiveSection] = useState(defaultSection);

  // ── États Users ──
  const [newUserAddress, setNewUserAddress] = useState("");
  const [newUserId, setNewUserId]           = useState("");
  const [userMessage, setUserMessage]       = useState(null);
  const [userLoading, setUserLoading]       = useState(false);
  const [usersLoading, setUsersLoading]     = useState(true);
  const [users, setUsers]                   = useState([]);

  // ── États Salles ──
  const [newSalleNom, setNewSalleNom]                   = useState("");
  const [newSalleCapacite, setNewSalleCapacite]         = useState("");
  const [newSalleLocalisation, setNewSalleLocalisation] = useState("");
  const [newSalleEquipements, setNewSalleEquipements]   = useState("");
  const [salleMessage, setSalleMessage]                 = useState(null);
  const [salleLoading, setSalleLoading]                 = useState(false);
  const [salles, setSalles]                             = useState([]);
  const [deletingSalleId, setDeletingSalleId]           = useState(null);

  // ── États Réservations ──
  const [reservations, setReservations] = useState([]);
  const [sallesMap, setSallesMap]       = useState({});
  const [filterActive, setFilterActive] = useState(true);

  // Sync section quand la prop change
  useEffect(() => {
    setActiveSection(defaultSection);
  }, [defaultSection]);

  // ── Vérifier admin ──
  const checkAdmin = useCallback(async () => {
    if (!accesContract || !account) return;
    const admin = await accesContract.methods.admin().call();
    setIsAdmin(admin.toLowerCase() === account.toLowerCase());
  }, [accesContract, account]);

  // ── Charger utilisateurs ──
  const fetchUsers = useCallback(async () => {
    if (!accesContract || !account || !web3) return;
    try {
      setUsersLoading(true);
      const allAccounts = await web3.eth.getAccounts();
      const liste = [];
      for (let i = 0; i < allAccounts.length; i++) {
        const addr = allAccounts[i];
        if (addr.toLowerCase() === account.toLowerCase()) continue;
        const auth = await accesContract.methods.isAuthorized(addr).call();
        if (auth) {
          const id = await accesContract.methods.getUserId(addr).call();
          liste.push({ address: addr, id });
        }
      }
      setUsers(liste);
    } catch (err) {
      console.error("Erreur chargement users:", err);
    } finally {
      setUsersLoading(false);
    }
  }, [accesContract, account, web3]);

  // ── Charger salles ──
  const fetchSalles = useCallback(async () => {
    if (!reservationContract) return;
    const result = await reservationContract.methods.getSalles().call();
    setSalles(result);
    const map = {};
    result.forEach((s) => { map[s.id] = s.nom; });
    setSallesMap(map);
  }, [reservationContract]);

  // ── Charger réservations ──
  const fetchReservations = useCallback(async () => {
    if (!reservationContract) return;
    const result = await reservationContract.methods.getReservations().call();
    setReservations(result);
  }, [reservationContract]);

  useEffect(() => {
    checkAdmin();
    fetchUsers();
    fetchSalles();
    fetchReservations();
  }, [checkAdmin, fetchUsers, fetchSalles, fetchReservations]);

  // ── Ajouter utilisateur ──
  const handleAddUser = async (e) => {
    e.preventDefault();
    setUserMessage(null);
    if (!web3.utils.isAddress(newUserAddress)) {
      setUserMessage({ type: "error", text: "Adresse Ethereum invalide." });
      return;
    }
    try {
      setUserLoading(true);
      await accesContract.methods
        .registerUser(newUserAddress, newUserId)
        .send({ from: account, gas: 200000 });
      setUserMessage({ type: "success", text: `✅ "${newUserId}" enregistré avec succès !` });
      setNewUserAddress("");
      setNewUserId("");
      fetchUsers();
    } catch (err) {
      setUserMessage({ type: "error", text: "❌ " + (err.message?.slice(0, 80) || "Erreur transaction") });
    } finally {
      setUserLoading(false);
    }
  };

  // ── Supprimer utilisateur ──
  const handleRevokeUser = async (address, id) => {
    if (!window.confirm(`Supprimer l'utilisateur "${id}" ?`)) return;
    setUserMessage(null);
    try {
      await accesContract.methods
        .revokeUser(address)
        .send({ from: account, gas: 200000 });
      setUserMessage({ type: "success", text: `✅ "${id}" supprimé avec succès.` });
      fetchUsers();
    } catch (err) {
      setUserMessage({ type: "error", text: "❌ Erreur lors de la suppression." });
    }
  };

  // ── Ajouter salle (sans image) ──
  const handleAddSalle = async (e) => {
    e.preventDefault();
    setSalleMessage(null);
    if (!newSalleNom || !newSalleCapacite) {
      setSalleMessage({ type: "error", text: "Nom et capacité obligatoires." });
      return;
    }
    try {
      setSalleLoading(true);
      await reservationContract.methods
        .ajouterSalle(
          newSalleNom,
          parseInt(newSalleCapacite),
          newSalleLocalisation,
          newSalleEquipements,
          "" // pas d'image
        )
        .send({ from: account, gas: 400000 });
      setSalleMessage({ type: "success", text: `✅ Salle "${newSalleNom}" ajoutée !` });
      setNewSalleNom("");
      setNewSalleCapacite("");
      setNewSalleLocalisation("");
      setNewSalleEquipements("");
      fetchSalles();
    } catch (err) {
      setSalleMessage({ type: "error", text: "❌ Erreur lors de l'ajout." });
    } finally {
      setSalleLoading(false);
    }
  };

  // ── Supprimer salle ──
  const handleDeleteSalle = async (salleId, salleNom) => {
    if (!window.confirm(`Supprimer "${salleNom}" ? Toutes ses réservations seront annulées.`)) return;
    setSalleMessage(null);
    try {
      setDeletingSalleId(salleId);
      await reservationContract.methods
        .supprimerSalle(salleId)
        .send({ from: account, gas: 300000 });
      setSalleMessage({ type: "success", text: `✅ Salle "${salleNom}" supprimée.` });
      fetchSalles();
      fetchReservations();
    } catch (err) {
      setSalleMessage({ type: "error", text: "❌ Erreur lors de la suppression." });
    } finally {
      setDeletingSalleId(null);
    }
  };

  // ── Annuler réservation (admin) ──
  const handleAnnulerAdmin = async (id) => {
    if (!window.confirm("Annuler cette réservation ?")) return;
    try {
      await reservationContract.methods
        .annulerReservation(id)
        .send({ from: account, gas: 200000 });
      fetchReservations();
    } catch (err) {
      console.error("Erreur annulation:", err);
    }
  };

  const formatDate = (timestamp) =>
    new Date(Number(timestamp) * 1000).toLocaleString("fr-FR");

  const reservationsFiltrees = filterActive
    ? reservations.filter((r) => r.active)
    : reservations;

  if (!isAdmin) {
    return (
      <div className="not-authorized">
        <div className="not-authorized-card">
          <span style={{ fontSize: "3rem" }}>⛔</span>
          <h2>Zone administrateur</h2>
          <p>Seul l'administrateur du contrat peut accéder à cette page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-panel">

      {/* ══════════════════════════════════
          SECTION UTILISATEURS
      ══════════════════════════════════ */}
      {activeSection === "users" && (
        <div className="admin-section">

          <h3>➕ Enregistrer un utilisateur</h3>
          <form onSubmit={handleAddUser} className="admin-form">
            <div className="form-group">
              <label>Adresse Ethereum</label>
              <input
                type="text"
                placeholder="0x..."
                value={newUserAddress}
                onChange={(e) => setNewUserAddress(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>ID Utilisateur</label>
              <input
                type="text"
                placeholder="ex: ETU004, PROF002..."
                value={newUserId}
                onChange={(e) => setNewUserId(e.target.value)}
                required
              />
            </div>
            {userMessage && (
              <div className={`alert alert-${userMessage.type}`}>{userMessage.text}</div>
            )}
            <button type="submit" className="btn-admin" disabled={userLoading}>
              {userLoading ? "Enregistrement..." : "Enregistrer"}
            </button>
          </form>

          <div className="admin-list-header">
            <h3>👥 Utilisateurs enregistrés ({users.length})</h3>
            <button className="btn-refresh" onClick={fetchUsers}>🔄 Rafraîchir</button>
          </div>

          <div className="admin-list">
            {usersLoading ? (
              <p className="loading-text">Chargement des utilisateurs...</p>
            ) : users.length === 0 ? (
              <p className="empty-text">Aucun utilisateur enregistré.</p>
            ) : (
              users.map((user) => (
                <div key={user.address} className="admin-list-item">
                  <div className="user-info-row">
                    <span className="user-id-badge">👤 {user.id}</span>
                    <span className="user-address-short">
                      {user.address.slice(0, 10)}...{user.address.slice(-8)}
                    </span>
                  </div>
                  <button
                    className="btn-danger"
                    onClick={() => handleRevokeUser(user.address, user.id)}
                  >
                    🗑️ Supprimer
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════
          SECTION SALLES
      ══════════════════════════════════ */}
      {activeSection === "salles" && (
        <div className="admin-section">

          <h3>➕ Ajouter une salle</h3>
          <form onSubmit={handleAddSalle} className="admin-form">

            <div className="form-group">
              <label>Nom de la salle *</label>
              <input
                type="text"
                placeholder="ex: Salle C305"
                value={newSalleNom}
                onChange={(e) => setNewSalleNom(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Capacité (personnes) *</label>
              <input
                type="number"
                placeholder="ex: 25"
                value={newSalleCapacite}
                onChange={(e) => setNewSalleCapacite(e.target.value)}
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label>Localisation</label>
              <input
                type="text"
                placeholder="ex: Bâtiment A - 2ème étage"
                value={newSalleLocalisation}
                onChange={(e) => setNewSalleLocalisation(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>
                Équipements{" "}
                <span style={{ color: "var(--text3)", fontWeight: 400 }}>
                  (séparés par des virgules)
                </span>
              </label>
              <input
                type="text"
                placeholder="ex: Vidéoprojecteur, WiFi, Tableau blanc"
                value={newSalleEquipements}
                onChange={(e) => setNewSalleEquipements(e.target.value)}
              />
            </div>

            {salleMessage && (
              <div className={`alert alert-${salleMessage.type}`}>{salleMessage.text}</div>
            )}

            <button type="submit" className="btn-admin" disabled={salleLoading}>
              {salleLoading ? "Ajout en cours..." : "Ajouter la salle"}
            </button>
          </form>

          {/* Liste salles */}
          <div className="admin-list-header">
            <h3>🚪 Salles existantes ({salles.length})</h3>
            <button className="btn-refresh" onClick={fetchSalles}>🔄 Rafraîchir</button>
          </div>

          <div className="admin-list">
            {salles.length === 0 ? (
              <p className="empty-text">Aucune salle enregistrée.</p>
            ) : (
              salles.map((s) => (
                <div key={s.id} className="admin-list-item admin-salle-item">
                  <div className="admin-salle-info">
                    <span className="salle-name-badge">🚪 {s.nom}</span>
                    <span className="admin-list-detail">
                      👥 {s.capacite} personnes
                      {s.localisation ? ` · 📍 ${s.localisation}` : ""}
                    </span>
                    {s.equipements && (
                      <span className="admin-list-detail" style={{ fontSize: "0.75rem" }}>
                        🔧 {s.equipements}
                      </span>
                    )}
                  </div>
                  <button
                    className="btn-danger"
                    onClick={() => handleDeleteSalle(s.id, s.nom)}
                    disabled={deletingSalleId === s.id}
                  >
                    {deletingSalleId === s.id ? "⏳..." : "🗑️ Supprimer"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════
          SECTION RÉSERVATIONS
      ══════════════════════════════════ */}
      {activeSection === "reservations" && (
        <div className="admin-section">

          <div className="admin-list-header">
            <h3>📋 Réservations ({reservationsFiltrees.length})</h3>
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <label style={{
                fontSize: "0.82rem",
                color: "var(--text2)",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                cursor: "pointer"
              }}>
                <input
                  type="checkbox"
                  checked={filterActive}
                  onChange={(e) => setFilterActive(e.target.checked)}
                />
                Actives seulement
              </label>
              <button className="btn-refresh" onClick={fetchReservations}>🔄 Rafraîchir</button>
            </div>
          </div>

          <div className="admin-list">
            {reservationsFiltrees.length === 0 ? (
              <p className="empty-text">Aucune réservation trouvée.</p>
            ) : (
              reservationsFiltrees.map((r) => (
                <div
                  key={r.id}
                  className="admin-list-item"
                  style={{ opacity: r.active ? 1 : 0.5 }}
                >
                  <div className="reservation-info">
                    <span className="reservation-salle">
                      🚪 {sallesMap[r.salleId] || `Salle #${r.salleId}`}
                      {!r.active && (
                        <span className="badge-annulee"> — Annulée</span>
                      )}
                    </span>
                    <span className="reservation-user">👤 {r.userId}</span>
                    <span className="reservation-dates">
                      📅 {formatDate(r.dateDebut)} → {formatDate(r.dateFin)}
                    </span>
                  </div>
                  {r.active && (
                    <button
                      className="btn-annuler"
                      onClick={() => handleAnnulerAdmin(r.id)}
                    >
                      Annuler
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;