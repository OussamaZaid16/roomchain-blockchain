import React from "react";
import { Web3Provider, useWeb3 } from "./context/Web3Context";
import { PaymasterProvider } from "./context/PaymasterContext";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import "./App.css";

const AppContent = () => {
  const { account, loading } = useWeb3();
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Initialisation...</p>
      </div>
    );
  }
  return account ? <Dashboard /> : <Login />;
};

const App = () => (
  <Web3Provider>
    <PaymasterProvider>
      <AppContent />
    </PaymasterProvider>
  </Web3Provider>
);

export default App;