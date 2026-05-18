import React, { useState, useEffect } from "react";
import { useWeb3 } from "../context/Web3Context";
import SalleList from "./SalleList";
import ReservationForm from "./ReservationForm";
import ReservationList from "./ReservationList";
import Admin from "./Admin";

const NAV_ITEMS = [
  {
    section: "ESPACE UTILISATEUR",
    items: [
      { id: "salles",       icon: "🚪", label: "Salles disponibles" },
      { id: "reservations", icon: "📋", label: "Mes réservations"   },
      { id: "stats",        icon: "📊", label: "Statistiques"       },
    ]
  },
  {
    section: "ADMINISTRATION",
    items: [
      { id: "admin-users",  icon: "👥", label: "Utilisateurs",    adminOnly: true },
      { id: "admin-salles", icon: "🏛️", label: "Gestion Salles",  adminOnly: true },
      { id: "admin-resa",   icon: "📊", label: "Toutes les Resa", adminOnly: true },
    ]
  }
];

const pageTitles = {
  salles:        "Salles disponibles",
  reservations:  "Mes réservations",
  stats:         "Statistiques",
  "admin-users": "Gestion des utilisateurs",
  "admin-salles":"Gestion des salles",
  "admin-resa":  "Toutes les réservations",
};

// ── Composant Statistiques ──
const Statistiques = ({ reservationContract, account }) => {
  const [stats, setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!reservationContract) return;
      try {
        const salles = await reservationContract.methods.getSalles().call();
        const resas  = await reservationContract.methods.getReservations().call();

        const actives  = resas.filter((r) => r.active);
        const annulees = resas.filter((r) => !r.active);
        const miennes  = resas.filter(
          (r) => r.reservePar.toLowerCase() === account.toLowerCase()
        );

        // Salle la plus réservée
        const countBySalle = {};
        resas.forEach((r) => {
          countBySalle[r.salleId] = (countBySalle[r.salleId] || 0) + 1;
        });
        const topSalleId = Object.keys(countBySalle).sort(
          (a, b) => countBySalle[b] - countBySalle[a]
        )[0];
        const topSalle = salles.find((s) => String(s.id) === String(topSalleId));

        setStats({
          totalSalles:       salles.length,
          totalReservations: resas.length,
          actives:           actives.length,
          annulees:          annulees.length,
          miennes:           miennes.length,
          tauxAnnulation:    resas.length > 0
            ? Math.round((annulees.length / resas.length) * 100)
            : 0,
          topSalle: topSalle?.nom || "—",
          salles,
          resas,
        });
      } catch (err) {
        console.error("Erreur stats:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [reservationContract, account]);

  if (loading) return <p className="loading-text">Chargement des statistiques...</p>;
  if (!stats)  return <p className="empty-text">Aucune donnée disponible.</p>;

  return (
    <div className="stats-page">

      {/* ── 6 cartes ── */}
      <div className="stats-row" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-icon blue">🚪</div>
          <div>
            <div className="stat-value">{stats.totalSalles}</div>
            <div className="stat-label">Salles enregistrées</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">📋</div>
          <div>
            <div className="stat-value">{stats.totalReservations}</div>
            <div className="stat-label">Réservations totales</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon amber">✅</div>
          <div>
            <div className="stat-value">{stats.actives}</div>
            <div className="stat-label">Réservations actives</div>
          </div>
        </div>
      </div>

      <div className="stats-row" style={{ marginBottom: 32 }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: "rgba(239,68,68,0.12)" }}>❌</div>
          <div>
            <div className="stat-value">{stats.annulees}</div>
            <div className="stat-label">Réservations annulées</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: "rgba(168,85,247,0.12)" }}>👤</div>
          <div>
            <div className="stat-value">{stats.miennes}</div>
            <div className="stat-label">Mes réservations</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: "rgba(245,158,11,0.12)" }}>📉</div>
          <div>
            <div className="stat-value">{stats.tauxAnnulation}%</div>
            <div className="stat-label">Taux d'annulation</div>
          </div>
        </div>
      </div>

      {/* ── Salle la plus réservée ── */}
      <div className="stats-records" style={{ gridTemplateColumns: "1fr", maxWidth: 400 }}>
        <div className="stats-record-card">
          <div className="stats-record-icon">🏆</div>
          <div className="stats-record-info">
            <div className="stats-record-label">Salle la plus réservée</div>
            <div className="stats-record-value">{stats.topSalle}</div>
          </div>
        </div>
      </div>

      {/* ── Répartition par salle ── */}
      <div className="stats-section">
        <h3 className="stats-section-title">📊 Réservations par salle</h3>
        <div className="stats-bars">
          {stats.salles.map((s) => {
            const count = stats.resas.filter(
              (r) => String(r.salleId) === String(s.id)
            ).length;
            const pct = stats.totalReservations > 0
              ? Math.round((count / stats.totalReservations) * 100)
              : 0;
            return (
              <div key={s.id} className="stats-bar-row">
                <div className="stats-bar-label">🚪 {s.nom}</div>
                <div className="stats-bar-track">
                  <div className="stats-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="stats-bar-count">{count} rés.</div>
              </div>
            );
          })}
          {stats.salles.length === 0 && (
            <p className="empty-text">Aucune salle enregistrée.</p>
          )}
        </div>
      </div>

      {/* ── Infos blockchain ── */}
      <div className="stats-section">
        <h3 className="stats-section-title">⛓️ Informations blockchain</h3>
        <div className="stats-info-grid">
          <div className="stats-info-item">
            <span className="stats-info-label">Réseau</span>
            <span className="stats-info-value">Ganache Local</span>
          </div>
          <div className="stats-info-item">
            <span className="stats-info-label">Chain ID</span>
            <span className="stats-info-value">5777</span>
          </div>
          <div className="stats-info-item">
            <span className="stats-info-label">Stockage</span>
            <span className="stats-info-value">On-chain ✅</span>
          </div>
          <div className="stats-info-item">
            <span className="stats-info-label">Technologie</span>
            <span className="stats-info-value">Ethereum / Solidity</span>
          </div>
        </div>
      </div>

    </div>
  );
};

// ── Dashboard principal ──
const Dashboard = () => {
  const { account, userId, isAuthorized, accesContract, reservationContract } = useWeb3();
  const [selectedSalle, setSelectedSalle] = useState(null);
  const [activeTab, setActiveTab]         = useState("salles");
  const [refreshKey, setRefreshKey]       = useState(0);
  const [isAdmin, setIsAdmin]             = useState(false);
  const [counts, setCounts]               = useState({ salles: 0, reservations: 0 });

  useEffect(() => {
    const checkAdmin = async () => {
      if (!accesContract || !account) return;
      const admin = await accesContract.methods.admin().call();
      setIsAdmin(admin.toLowerCase() === account.toLowerCase());
    };
    checkAdmin();
  }, [accesContract, account]);

  useEffect(() => {
    const fetchCounts = async () => {
      if (!reservationContract) return;
      try {
        const salles = await reservationContract.methods.getSalles().call();
        const resas  = await reservationContract.methods.getReservations().call();
        setCounts({
          salles: salles.length,
          reservations: resas.filter((r) => r.active).length,
        });
      } catch (err) { /* silent */ }
    };
    fetchCounts();
  }, [reservationContract, refreshKey]);

  if (!isAuthorized && !isAdmin) {
    return (
      <div className="not-authorized">
        <div className="not-authorized-card">
          <span style={{ fontSize: "3rem" }}>🔒</span>
          <h2>Accès refusé</h2>
          <p>
            Votre adresse <code>{account}</code> n'est pas enregistrée
            dans le système. Contactez l'administrateur.
          </p>
        </div>
      </div>
    );
  }

  const initials = (userId || "AD").slice(0, 2).toUpperCase();

  return (
    <div className="dashboard">

      {/* ── SIDEBAR ── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">🏛️</div>
          <h2>RoomChain</h2>
          <p>Réservation décentralisée</p>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((group) => {
            const visibleItems = group.items.filter(
              (item) => !item.adminOnly || isAdmin
            );
            if (visibleItems.length === 0) return null;
            return (
              <React.Fragment key={group.section}>
                <div className="sidebar-section-label">{group.section}</div>
                {visibleItems.map((item) => (
                  <button
                    key={item.id}
                    className={`sidebar-btn ${activeTab === item.id ? "active" : ""}`}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSelectedSalle(null);
                    }}
                  >
                    <span className="sidebar-btn-icon">{item.icon}</span>
                    <span className="sidebar-btn-label">{item.label}</span>
                    {item.id === "salles" && counts.salles > 0 && (
                      <span className="sidebar-count">{counts.salles}</span>
                    )}
                    {item.id === "reservations" && counts.reservations > 0 && (
                      <span className="sidebar-count">{counts.reservations}</span>
                    )}
                  </button>
                ))}
                <div className="sidebar-divider" />
              </React.Fragment>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-id">
                {isAdmin && !userId ? "Administrateur" : userId}
                {isAdmin && (
                  <span className="admin-badge" style={{ marginLeft: 6 }}>Admin</span>
                )}
              </div>
              <div className="sidebar-user-addr">
                {account?.slice(0, 6)}...{account?.slice(-4)}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <div className="dashboard-main">
        <header className="topbar">
          <span className="topbar-title">{pageTitles[activeTab]}</span>
          <div className="topbar-right">
            <div className="chain-pill">
              <span className="chain-dot" />
              Ganache Local
            </div>
            <div className="network-pill">⛓️ Chain ID 5777</div>
          </div>
        </header>

        <main className="page-content">

          {/* Stats cards */}
          {(activeTab === "salles" || activeTab === "reservations") && (
            <div className="stats-row">
              <div className="stat-card">
                <div className="stat-icon blue">🚪</div>
                <div>
                  <div className="stat-value">{counts.salles}</div>
                  <div className="stat-label">Salles disponibles</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon green">✅</div>
                <div>
                  <div className="stat-value">{counts.reservations}</div>
                  <div className="stat-label">Réservations actives</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon amber">⛓️</div>
                <div>
                  <div className="stat-value">On-chain</div>
                  <div className="stat-label">Stockage décentralisé</div>
                </div>
              </div>
            </div>
          )}

          {/* ── Salles ── */}
          {activeTab === "salles" && (
            <div>
              <div className="page-header">
                <h2>Choisissez une salle</h2>
                <p>Cliquez sur une salle pour la réserver</p>
              </div>
              <SalleList
                onSelectSalle={setSelectedSalle}
                selectedSalleId={selectedSalle?.id}
              />
              {selectedSalle && (
                <ReservationForm
                  salle={selectedSalle}
                  onSuccess={() => {
                    setRefreshKey((k) => k + 1);
                    setSelectedSalle(null);
                    setActiveTab("reservations");
                  }}
                />
              )}
            </div>
          )}

          {/* ── Mes réservations ── */}
          {activeTab === "reservations" && (
            <div>
              <div className="page-header">
                <h2>Mes réservations</h2>
                <p>Vos réservations actives</p>
              </div>
              <ReservationList refresh={refreshKey} />
            </div>
          )}

          {/* ── Statistiques ── */}
          {activeTab === "stats" && (
            <div>
              <div className="page-header">
                <h2>Statistiques</h2>
                <p>Tableau de bord des données on-chain</p>
              </div>
              <Statistiques
                reservationContract={reservationContract}
                account={account}
              />
            </div>
          )}

          {/* ── Admin ── */}
          {activeTab === "admin-users"  && isAdmin && <Admin defaultSection="users" />}
          {activeTab === "admin-salles" && isAdmin && <Admin defaultSection="salles" />}
          {activeTab === "admin-resa"   && isAdmin && <Admin defaultSection="reservations" />}

        </main>
      </div>
    </div>
  );
};

export default Dashboard;