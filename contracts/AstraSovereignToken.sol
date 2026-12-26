// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract AstraSovereignToken {
    string public constant name = "ASTRA Sovereign VDC";
    string public constant symbol = "ASTRA";
    uint8 public constant decimals = 18;
    uint256 public totalSupply;
    address public owner;
    mapping(address => uint256) public balanceOf;
    event Transfer(address indexed from, address indexed to, uint256 value);
    event PoPCSettled(uint256 indexed blockEpoch, uint256 joules, uint256 minted);

    constructor(address treasury) {
        owner = treasury;
        uint256 initSupply = 829_000_000 * 10 ** uint256(decimals);
        totalSupply = initSupply;
        balanceOf[treasury] = initSupply;
        emit Transfer(address(0), treasury, initSupply);
    }

    function settlePoPC(uint256 epoch, uint256 joules, uint256 reward) external {
        require(msg.sender == owner, "ONLY_SOVEREIGN_OWNER");
        totalSupply += reward;
        balanceOf[owner] += reward;
        emit PoPCSettled(epoch, joules, reward);
    }
}
