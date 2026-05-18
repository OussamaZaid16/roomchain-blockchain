// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "./AccesControl.sol";

contract Reservation {
    AccesControl private accesControl;
    address public paymasterAddress;

    struct Salle {
        uint id;
        string nom;
        uint capacite;
        string localisation;
        string equipements;
        bool existe;
    }

    struct ReservationInfo {
        uint id;
        uint salleId;
        address reservePar;
        string userId;
        uint dateDebut;
        uint dateFin;
        bool active;
    }

    uint public salleCount = 0;
    uint public reservationCount = 0;

    mapping(uint => Salle) public salles;
    mapping(uint => ReservationInfo) public reservations;

    event SalleAjoutee(uint indexed salleId, string nom);
    event SalleSupprimee(uint indexed salleId);
    event SalleReservee(uint indexed reservationId, uint salleId, address reservePar);
    event ReservationAnnulee(uint indexed reservationId);

    modifier seulementAutorise() {
        require(
            accesControl.isAuthorized(msg.sender) ||
            msg.sender == paymasterAddress,
            "Acces refuse : non autorise"
        );
        _;
    }

    modifier seulementAdmin() {
        require(msg.sender == accesControl.admin(), "Acces refuse : admin uniquement");
        _;
    }

    constructor(address _accesControlAddress) {
        accesControl = AccesControl(_accesControlAddress);
    }

    // L'admin définit l'adresse du Paymaster
    function setPaymaster(address _paymaster) public seulementAdmin {
        paymasterAddress = _paymaster;
    }

    function ajouterSalle(
        string memory _nom,
        uint _capacite,
        string memory _localisation,
        string memory _equipements
    ) public seulementAdmin {
        salleCount++;
        salles[salleCount] = Salle(
            salleCount, _nom, _capacite, _localisation, _equipements, true
        );
        emit SalleAjoutee(salleCount, _nom);
    }

    function supprimerSalle(uint _salleId) public seulementAdmin {
        require(salles[_salleId].existe, "Salle inexistante");
        for (uint i = 1; i <= reservationCount; i++) {
            if (reservations[i].salleId == _salleId && reservations[i].active) {
                reservations[i].active = false;
                emit ReservationAnnulee(i);
            }
        }
        salles[_salleId].existe = false;
        emit SalleSupprimee(_salleId);
    }

    function estDisponible(uint _salleId, uint _debut, uint _fin) public view returns (bool) {
        for (uint i = 1; i <= reservationCount; i++) {
            ReservationInfo memory r = reservations[i];
            if (r.salleId == _salleId && r.active) {
                if (!(_fin <= r.dateDebut || _debut >= r.dateFin)) {
                    return false;
                }
            }
        }
        return true;
    }

    function reserverSalle(uint _salleId, uint _debut, uint _fin) public seulementAutorise {
        require(salles[_salleId].existe, "Salle inexistante");
        require(_fin > _debut, "Dates invalides");
        require(estDisponible(_salleId, _debut, _fin), "Salle deja reservee sur ce creneau");

        // Si appel depuis Paymaster, on récupère l'userId de tx.origin
        address reservant = (msg.sender == paymasterAddress) ? tx.origin : msg.sender;
        string memory userId = accesControl.getUserId(reservant);

        reservationCount++;
        reservations[reservationCount] = ReservationInfo(
            reservationCount, _salleId, reservant, userId, _debut, _fin, true
        );
        emit SalleReservee(reservationCount, _salleId, reservant);
    }

    function annulerReservation(uint _reservationId) public {
        ReservationInfo storage r = reservations[_reservationId];
        require(r.active, "Reservation deja annulee");
        address annulant = (msg.sender == paymasterAddress) ? tx.origin : msg.sender;
        require(
            r.reservePar == annulant || annulant == accesControl.admin(),
            "Non autorise a annuler"
        );
        r.active = false;
        emit ReservationAnnulee(_reservationId);
    }

    function getSalles() public view returns (Salle[] memory) {
        uint count = 0;
        for (uint i = 1; i <= salleCount; i++) {
            if (salles[i].existe) count++;
        }
        Salle[] memory liste = new Salle[](count);
        uint index = 0;
        for (uint i = 1; i <= salleCount; i++) {
            if (salles[i].existe) {
                liste[index] = salles[i];
                index++;
            }
        }
        return liste;
    }

    function getReservations() public view returns (ReservationInfo[] memory) {
        ReservationInfo[] memory liste = new ReservationInfo[](reservationCount);
        for (uint i = 1; i <= reservationCount; i++) {
            liste[i - 1] = reservations[i];
        }
        return liste;
    }
}