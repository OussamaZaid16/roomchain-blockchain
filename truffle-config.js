module.exports = {
  networks: {
    development: {
      host: "127.0.0.1",
      port: 7545,        // Port de Ganache UI
      network_id: "*",   // Accepte n'importe quel network ID
    },
  },
  compilers: {
    solc: {
      version: "0.8.19",
    },
  },
};