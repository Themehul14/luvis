# LUVIS - Web3 Dating App

LUVIS (L-O-V-I-S) is a next-generation Web3 dating application that leverages blockchain technology to enhance user trust, ownership of data, and privacy.

## Features

- **Zero-Knowledge Login**: Seamless onboarding with Google OAuth via Sui's zkLogin
- **NFT-Based Profiles**: Each user profile is a verifiable NFT on Sui blockchain
- **Decentralized Storage**: Profile photos and content stored via Walrus Protocol
- **Privacy-First Messaging**: End-to-end encrypted chat using Seal protocol
- **Cross-Platform**: Mobile app for iOS and Android

## Technology Stack

- **Blockchain**: Sui Network with Move smart contracts
- **Storage**: Walrus Protocol for decentralized file storage
- **Privacy**: Seal Protocol for secret management and encryption
- **Frontend**: React Native for cross-platform mobile development
- **Authentication**: Sui zkLogin + Google OAuth integration

## Project Structure

```
lovis/
├── contracts/          # Move smart contracts
├── mobile/            # React Native mobile app
├── backend/           # Node.js backend services
├── docs/              # Documentation
└── scripts/           # Deployment and utility scripts
```

## Development Setup

1. Install Sui CLI
2. Install Node.js and React Native CLI
3. Set up development environment
4. Deploy contracts to Sui testnet
5. Configure environment variables

## Getting Started

See individual README files in each directory for specific setup instructions.
