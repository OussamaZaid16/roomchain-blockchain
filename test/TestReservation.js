const AccesControl = artifacts.require("AccesControl");
const Reservation = artifacts.require("Reservation");

contract("AccesControl", (accounts) => {
  const admin = accounts[0];
  const user1 = accounts[1];
  const user2 = accounts[2];
  const inconnu = accounts[3];

  let accesInstance;

  beforeEach(async () => {
    accesInstance = await AccesControl.new({ from: admin });
  });

  it("L'admin est bien défini à la création", async () => {
    const adminAddr = await accesInstance.admin();
    assert.equal(adminAddr, admin, "L'admin doit être accounts[0]");
  });

  it("L'admin peut enregistrer un utilisateur", async () => {
    await accesInstance.registerUser(user1, "ETU001", { from: admin });
    const autorise = await accesInstance.isAuthorized(user1);
    assert.equal(autorise, true, "user1 doit être autorisé");
  });

  it("Un non-admin ne peut pas enregistrer un utilisateur", async () => {
    try {
      await accesInstance.registerUser(user2, "ETU002", { from: inconnu });
      assert.fail("Aurait dû échouer");
    } catch (err) {
      assert.include(err.message, "revert", "Doit revert");
    }
  });

  it("getUserId retourne le bon ID", async () => {
    await accesInstance.registerUser(user1, "ETU001", { from: admin });
    const id = await accesInstance.getUserId(user1);
    assert.equal(id, "ETU001", "L'ID doit être ETU001");
  });

  it("L'admin peut révoquer un utilisateur", async () => {
    await accesInstance.registerUser(user1, "ETU001", { from: admin });
    await accesInstance.revokeUser(user1, { from: admin });
    const autorise = await accesInstance.isAuthorized(user1);
    assert.equal(autorise, false, "user1 ne doit plus être autorisé");
  });
});

contract("Reservation", (accounts) => {
  const admin = accounts[0];
  const user1 = accounts[1];
  const user2 = accounts[2];
  const inconnu = accounts[3];

  let accesInstance;
  let resInstance;

  // Timestamps de test
  const maintenant = Math.floor(Date.now() / 1000);
  const debut1 = maintenant + 3600;       // Dans 1h
  const fin1   = maintenant + 7200;       // Dans 2h
  const debut2 = maintenant + 5400;       // Dans 1h30 (conflit)
  const fin2   = maintenant + 9000;       // Dans 2h30

  beforeEach(async () => {
    accesInstance = await AccesControl.new({ from: admin });
    resInstance   = await Reservation.new(accesInstance.address, { from: admin });

    // Enregistre les utilisateurs
    await accesInstance.registerUser(user1, "ETU001", { from: admin });
    await accesInstance.registerUser(user2, "ETU002", { from: admin });

    // Ajoute une salle
    await resInstance.ajouterSalle("Salle A101", 30, { from: admin });
  });

  it("L'admin peut ajouter une salle", async () => {
    const salles = await resInstance.getSalles();
    assert.equal(salles.length, 1, "Doit y avoir 1 salle");
    assert.equal(salles[0].nom, "Salle A101");
  });

  it("Un utilisateur autorisé peut réserver une salle", async () => {
    await resInstance.reserverSalle(1, debut1, fin1, { from: user1 });
    const reservations = await resInstance.getReservations();
    assert.equal(reservations.length, 1, "Doit y avoir 1 réservation");
    assert.equal(reservations[0].userId, "ETU001");
  });

  it("Un utilisateur non autorisé ne peut pas réserver", async () => {
    try {
      await resInstance.reserverSalle(1, debut1, fin1, { from: inconnu });
      assert.fail("Aurait dû échouer");
    } catch (err) {
      assert.include(err.message, "revert");
    }
  });

  it("Deux réservations en conflit sont refusées", async () => {
    await resInstance.reserverSalle(1, debut1, fin1, { from: user1 });
    try {
      await resInstance.reserverSalle(1, debut2, fin2, { from: user2 });
      assert.fail("Aurait dû échouer : conflit de créneau");
    } catch (err) {
      assert.include(err.message, "revert");
    }
  });

  it("Un utilisateur peut annuler sa propre réservation", async () => {
    await resInstance.reserverSalle(1, debut1, fin1, { from: user1 });
    await resInstance.annulerReservation(1, { from: user1 });
    const reservations = await resInstance.getReservations();
    assert.equal(reservations[0].active, false, "Doit être inactive");
  });

  it("Un utilisateur ne peut pas annuler la réservation d'un autre", async () => {
    await resInstance.reserverSalle(1, debut1, fin1, { from: user1 });
    try {
      await resInstance.annulerReservation(1, { from: user2 });
      assert.fail("Aurait dû échouer");
    } catch (err) {
      assert.include(err.message, "revert");
    }
  });

  it("La disponibilité est correctement vérifiée", async () => {
    await resInstance.reserverSalle(1, debut1, fin1, { from: user1 });

    const dispo = await resInstance.estDisponible(1, debut1, fin1);
    assert.equal(dispo, false, "Salle occupée");

    const debutLibre = maintenant + 10000;
    const finLibre   = maintenant + 12000;
    const dispoLibre = await resInstance.estDisponible(1, debutLibre, finLibre);
    assert.equal(dispoLibre, true, "Salle libre sur ce créneau");
  });
});