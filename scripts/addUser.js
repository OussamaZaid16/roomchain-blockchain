const AccesControl = artifacts.require("AccesControl");

module.exports = async function (callback) {
  try {
    const instance = await AccesControl.deployed();
    const accounts = await web3.eth.getAccounts();

    // accounts[0] = admin (déjà connecté)
    // On enregistre accounts[1] avec l'ID "ETU001"
    await instance.registerUser(accounts[1], "ETU001", { from: accounts[0] });
    console.log(`✅ Utilisateur enregistré : ${accounts[1]} → ID: ETU001`);

    // On peut en ajouter d'autres
    await instance.registerUser(accounts[2], "ETU002", { from: accounts[0] });
    console.log(`✅ Utilisateur enregistré : ${accounts[2]} → ID: ETU002`);

    callback();
  } catch (err) {
    console.error("❌ Erreur:", err);
    callback(err);
  }
};