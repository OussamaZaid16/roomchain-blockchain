// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract AccesControl {
    address public admin;

    // Mapping : adresse Ethereum → ID utilisateur autorisé
    mapping(address => string) private userIds;

    // Mapping : ID → est-il autorisé ?
    mapping(string => bool) private authorizedIds;

    // Liste des adresses enregistrées (pour itérer)
    address[] private registeredUsers;

    event UserRegistered(address indexed userAddress, string userId);
    event UserRevoked(address indexed userAddress);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Acces refuse : admin uniquement");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    // L'admin ajoute un utilisateur autorisé
    function registerUser(address _userAddress, string memory _userId) public onlyAdmin {
        require(bytes(_userId).length > 0, "ID invalide");
        require(bytes(userIds[_userAddress]).length == 0, "Utilisateur deja enregistre");

        userIds[_userAddress] = _userId;
        authorizedIds[_userId] = true;
        registeredUsers.push(_userAddress);

        emit UserRegistered(_userAddress, _userId);
    }

    // Vérifie si une adresse est autorisée
    function isAuthorized(address _userAddress) public view returns (bool) {
        return bytes(userIds[_userAddress]).length > 0;
    }

    // Récupère l'ID d'un utilisateur
    function getUserId(address _userAddress) public view returns (string memory) {
        require(isAuthorized(_userAddress), "Utilisateur non autorise");
        return userIds[_userAddress];
    }

    // Révoquer un utilisateur
    function revokeUser(address _userAddress) public onlyAdmin {
        string memory userId = userIds[_userAddress];
        authorizedIds[userId] = false;
        delete userIds[_userAddress];
        emit UserRevoked(_userAddress);
    }
}