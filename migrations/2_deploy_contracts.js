const AccesControl = artifacts.require("AccesControl");
const Reservation  = artifacts.require("Reservation");
const Paymaster    = artifacts.require("Paymaster");

module.exports = async function (deployer, network, accounts) {

  // 1. Déployer AccesControl
  await deployer.deploy(AccesControl);
  const accesControl = await AccesControl.deployed();
  console.log("✅ AccesControl :", accesControl.address);

  // 2. Déployer Reservation
  await deployer.deploy(Reservation, accesControl.address);
  const reservationInstance = await Reservation.deployed();
  console.log("✅ Reservation  :", reservationInstance.address);

  // 3. Déployer Paymaster
  await deployer.deploy(Paymaster, accesControl.address, reservationInstance.address);
  const paymaster = await Paymaster.deployed();
  console.log("✅ Paymaster    :", paymaster.address);

  // 4. Alimenter le Paymaster avec 2 ETH
  await paymaster.send(web3.utils.toWei("2", "ether"), { from: accounts[0] });
  console.log("💰 Paymaster alimenté avec 2 ETH");
};