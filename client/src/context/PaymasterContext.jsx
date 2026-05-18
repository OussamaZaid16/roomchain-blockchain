import React, { createContext, useContext, useState, useEffect } from "react";
import { useWeb3 } from "./Web3Context";
import PaymasterABI from "../contracts/Paymaster.json";

const PaymasterContext = createContext();
export const usePaymaster = () => useContext(PaymasterContext);

export const PaymasterProvider = ({ children }) => {
  const { web3, account } = useWeb3();
  const [paymasterContract, setPaymasterContract] = useState(null);
  const [paymasterInfos, setPaymasterInfos]       = useState(null);
  const [usePaymasterMode, setUsePaymasterMode]   = useState(false);

  useEffect(() => {
    const init = async () => {
      if (!web3 || !account) return;
      const networkId = await web3.eth.net.getId();
      const data = PaymasterABI.networks[networkId];
      if (!data) return;
      const instance = new web3.eth.Contract(PaymasterABI.abi, data.address);
      setPaymasterContract(instance);
      await fetchInfos(instance);
    };
    init();
  }, [web3, account]);

  const fetchInfos = async (contract) => {
    try {
      const infos = await contract.methods.getInfos().call();
      const peutSponsroriser = account
        ? await contract.methods.peutSponsroriser(account).call()
        : false;
      setPaymasterInfos({
        balance:        web3.utils.fromWei(infos.balance, "ether"),
        txSponsorisees: infos.txSponsorisees,
        gasTotalPaye:   infos.gasTotalPaye,
        limiteJour:     infos.limiteJour,
        peutSponsroriser,
      });
    } catch (err) {
      console.error("Erreur infos Paymaster:", err);
    }
  };

  return (
    <PaymasterContext.Provider value={{
      paymasterContract,
      paymasterInfos,
      usePaymasterMode,
      setUsePaymasterMode,
      fetchInfos: () => paymasterContract && fetchInfos(paymasterContract),
    }}>
      {children}
    </PaymasterContext.Provider>
  );
};