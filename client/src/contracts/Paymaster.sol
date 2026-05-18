// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./AccesControl.sol";
import "./Reservation.sol";

contract Paymaster {
    address public owner;
    AccesControl private accesControl;
    Reservation  private reservation;

    // Stats
    uint public totalTransactionsSponsorisees;
    uint public totalGasPaye;

    // Limite de gas sponsorisé par utilisateur par jour
    uint public limiteGasParJour = 500000;
    mapping(address => uint) public gasUtiliseAujourdhui;
    mapping(address => uint) public dernierJour;

    event TransactionSponsorisee(
        address indexed utilisateur,
        string userId,
        string typeAction,
        uint gasUtilise
    );
    event FondsDeposes(address indexed deposeur, uint montant);
    event FondsRetires(uint montant);

    modifier seulementOwner() {
        require(msg.sender == owner, "Paymaster: owner uniquement");
        _;
    }

    constructor(address _accesControl, address _reservation) {
        owner = msg.sender;
        accesControl = AccesControl(_accesControl);
        reservation  = Reservation(_reservation);
    }

    // Déposer des fonds dans le Paymaster
    receive() external payable {
        emit FondsDeposes(msg.sender, msg.value);
    }

    // Vérifier si le Paymaster peut sponsoriser cet utilisateur
    function peutSponsroriser(address _user) public view returns (bool) {
        if (!accesControl.isAuthorized(_user)) return false;
        if (address(this).balance == 0) return false;

        uint jour = block.timestamp / 86400;
        uint gasDejaUtilise = (dernierJour[_user] == jour)
            ? gasUtiliseAujourdhui[_user]
            : 0;

        return gasDejaUtilise < limiteGasParJour;
    }

    // Sponsoriser une réservation de salle
    function sponsoriserReservation(
        uint _salleId,
        uint _debut,
        uint _fin
    ) external {
        require(accesControl.isAuthorized(msg.sender), "Utilisateur non autorise");
        require(address(this).balance > 0, "Paymaster: fonds insuffisants");
        require(peutSponsroriser(msg.sender), "Limite de gas journaliere atteinte");

        uint gasDebut = gasleft();

        // Exécute la réservation au nom de l'utilisateur
        reservation.reserverSalle(_salleId, _debut, _fin);

        uint gasUtilise = gasDebut - gasleft();

        // Met à jour les stats
        uint jour = block.timestamp / 86400;
        if (dernierJour[msg.sender] != jour) {
            gasUtiliseAujourdhui[msg.sender] = 0;
            dernierJour[msg.sender] = jour;
        }
        gasUtiliseAujourdhui[msg.sender] += gasUtilise;
        totalTransactionsSponsorisees++;
        totalGasPaye += gasUtilise;

        string memory userId = accesControl.getUserId(msg.sender);
        emit TransactionSponsorisee(msg.sender, userId, "reservation", gasUtilise);
    }

    // Sponsoriser une annulation
    function sponsoriserAnnulation(uint _reservationId) external {
        require(accesControl.isAuthorized(msg.sender), "Utilisateur non autorise");
        require(address(this).balance > 0, "Paymaster: fonds insuffisants");

        uint gasDebut = gasleft();

        reservation.annulerReservation(_reservationId);

        uint gasUtilise = gasDebut - gasleft();
        totalTransactionsSponsorisees++;
        totalGasPaye += gasUtilise;

        string memory userId = accesControl.getUserId(msg.sender);
        emit TransactionSponsorisee(msg.sender, userId, "annulation", gasUtilise);
    }

    // Infos du Paymaster
    function getInfos() public view returns (
        uint balance,
        uint txSponsorisees,
        uint gasTotalPaye,
        uint limiteJour
    ) {
        return (
            address(this).balance,
            totalTransactionsSponsorisees,
            totalGasPaye,
            limiteGasParJour
        );
    }

    // Changer la limite de gas journalière
    function setLimiteGas(uint _limite) external seulementOwner {
        limiteGasParJour = _limite;
    }

    // Retirer les fonds
    function retirerFonds(uint _montant) external seulementOwner {
        require(address(this).balance >= _montant, "Fonds insuffisants");
        payable(owner).transfer(_montant);
        emit FondsRetires(_montant);
    }
}