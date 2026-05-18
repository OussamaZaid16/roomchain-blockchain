// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract AccesControl {
    address public admin;

    mapping(address => string) private userIds;
    mapping(string => bool) private authorizedIds;
    mapping(string => address) private idToAddress;

    address[] private registeredUsers;

    event UserRegistered(address indexed userAddress, string userId);
    event UserRevoked(address indexed userAddress, string userId);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Acces refuse : admin uniquement");
        _;
    }

    modifier adresseValide(address _addr) {
        require(_addr != address(0), "Adresse invalide");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function registerUser(address _userAddress, string memory _userId)
        public onlyAdmin adresseValide(_userAddress)
    {
        require(bytes(_userId).length > 0, "ID vide interdit");
        require(bytes(_userId).length <= 20, "ID trop long");
        require(bytes(userIds[_userAddress]).length == 0, "Adresse deja enregistree");
        require(idToAddress[_userId] == address(0), "ID deja utilise");

        userIds[_userAddress] = _userId;
        authorizedIds[_userId] = true;
        idToAddress[_userId] = _userAddress;
        registeredUsers.push(_userAddress);

        emit UserRegistered(_userAddress, _userId);
    }

    function isAuthorized(address _userAddress) public view returns (bool) {
        return bytes(userIds[_userAddress]).length > 0;
    }

    function getUserId(address _userAddress) public view returns (string memory) {
        require(isAuthorized(_userAddress), "Utilisateur non autorise");
        return userIds[_userAddress];
    }

    function revokeUser(address _userAddress)
        public onlyAdmin adresseValide(_userAddress)
    {
        require(isAuthorized(_userAddress), "Utilisateur non enregistre");
        string memory userId = userIds[_userAddress];
        delete idToAddress[userId];
        delete authorizedIds[userId];
        delete userIds[_userAddress];
        emit UserRevoked(_userAddress, userId);
    }

    function getUsers()
        public view onlyAdmin
        returns (address[] memory, string[] memory)
    {
        uint count = 0;
        for (uint i = 0; i < registeredUsers.length; i++) {
            if (bytes(userIds[registeredUsers[i]]).length > 0) count++;
        }

        address[] memory addrs = new address[](count);
        string[]  memory ids   = new string[](count);
        uint index = 0;

        for (uint i = 0; i < registeredUsers.length; i++) {
            address addr = registeredUsers[i];
            if (bytes(userIds[addr]).length > 0) {
                addrs[index] = addr;
                ids[index]   = userIds[addr];
                index++;
            }
        }
        return (addrs, ids);
    }
}