import React, { createContext, useContext, useState, useEffect } from "react";
import Web3 from "web3";
import AccesControlABI from "../contracts/AccesControl.json";
import ReservationABI from "../contracts/Reservation.json";

const Web3Context = createContext();

export const useWeb3 = () => useContext(Web3Context);

export const Web3Provider = ({ children }) => {
  const [web3, setWeb3] = useState(null);
  const [account, setAccount] = useState(null);
  const [accesContract, setAccesContract] = useState(null);
  const [reservationContract, setReservationContract] = useState(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(true);

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("MetaMask non détecté ! Installez MetaMask.");
      return;
    }

    try {
      setLoading(true);
      const web3Instance = new Web3(window.ethereum);
      await window.ethereum.request({ method: "eth_requestAccounts" });

      const accounts = await web3Instance.eth.getAccounts();
      const networkId = await web3Instance.eth.net.getId();

      // Récupère les adresses déployées depuis les JSON Truffle
      const accesData = AccesControlABI.networks[networkId];
      const reservData = ReservationABI.networks[networkId];

      if (!accesData || !reservData) {
        alert("Contrats non trouvés sur ce réseau. Vérifiez Ganache et truffle migrate.");
        setLoading(false);
        return;
      }

      const accesInstance = new web3Instance.eth.Contract(
        AccesControlABI.abi,
        accesData.address
      );
      const reservInstance = new web3Instance.eth.Contract(
        ReservationABI.abi,
        reservData.address
      );

      setWeb3(web3Instance);
      setAccount(accounts[0]);
      setAccesContract(accesInstance);
      setReservationContract(reservInstance);

      // Vérifie si ce compte est autorisé
      const authorized = await accesInstance.methods
        .isAuthorized(accounts[0])
        .call();

      setIsAuthorized(authorized);

      if (authorized) {
        const id = await accesInstance.methods.getUserId(accounts[0]).call();
        setUserId(id);
      }
    } catch (err) {
      console.error("Erreur connexion:", err);
    } finally {
      setLoading(false);
    }
  };

  // Détecte le changement de compte MetaMask
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", () => {
        window.location.reload();
      });
    }
    setLoading(false);
  }, []);

  return (
    <Web3Context.Provider
      value={{
        web3,
        account,
        accesContract,
        reservationContract,
        isAuthorized,
        userId,
        loading,
        connectWallet,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
};