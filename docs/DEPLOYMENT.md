# LUVIS Deployment Guide

## Prerequisites

### System Requirements
- Node.js 18+ and npm
- React Native CLI
- Sui CLI
- MongoDB
- Redis
- Git

### Platform-Specific Requirements

#### macOS (for iOS development)
- Xcode 14+
- CocoaPods
- iOS Simulator

#### Linux/Windows (for Android development)
- Android Studio
- Android SDK
- Java Development Kit (JDK) 11+

## Quick Start

### 1. Clone Repository
```bash
git clone <repository-url>
cd lovis
```

### 2. Run Setup Script
```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

### 3. Configure Environment
```bash
# Backend configuration
cp backend/env.example backend/.env
# Edit backend/.env with your configuration

# Mobile configuration
cp mobile/env.example mobile/.env
# Edit mobile/.env with your configuration
```

### 4. Deploy Contracts
```bash
cd contracts
sui move build
sui client publish --gas-budget 100000000
# Copy the package ID to backend/.env
```

### 5. Start Services
```bash
# Terminal 1: Start backend
cd backend
npm run dev

# Terminal 2: Start mobile development server
cd mobile
npm start

# Terminal 3: Run on device/emulator
npx react-native run-android  # or run-ios
```

## Detailed Setup

### Backend Setup

#### 1. Install Dependencies
```bash
cd backend
npm install
```

#### 2. Configure Environment Variables
Create `backend/.env` with the following variables:

```env
# Server Configuration
NODE_ENV=development
PORT=3000
CLIENT_URL=http://localhost:3000

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/lovis

# Redis Configuration
REDIS_URL=redis://localhost:6379

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Sui Blockchain Configuration
SUI_NETWORK=testnet
SUI_RPC_URL=https://fullnode.testnet.sui.io:443
SUI_PACKAGE_ID=0x0  # Update after contract deployment
SUI_PROFILE_MODULE=lovis_profile

# Walrus Configuration
WALRUS_API_URL=https://testnet.walrus.xyz/api/v1
WALRUS_API_KEY=your-walrus-api-key

# Seal Configuration
SEAL_API_URL=https://testnet.seal.xyz/api/v1
SEAL_API_KEY=your-seal-api-key
```

#### 3. Start Backend
```bash
npm run dev
```

### Mobile App Setup

#### 1. Install Dependencies
```bash
cd mobile
npm install
```

#### 2. iOS Setup (macOS only)
```bash
cd ios
pod install
cd ..
```

#### 3. Android Setup
- Open Android Studio
- Install Android SDK and build tools
- Set up Android emulator or connect device

#### 4. Configure App
Create `mobile/src/config/config.ts`:

```typescript
export const config = {
  API_BASE_URL: 'http://localhost:3000/api',
  SUI_NETWORK: 'testnet',
  SUI_RPC_URL: 'https://fullnode.testnet.sui.io:443',
  GOOGLE_CLIENT_ID: 'your-google-client-id',
};
```

#### 5. Start Development Server
```bash
npm start
```

#### 6. Run on Device/Emulator
```bash
# Android
npx react-native run-android

# iOS
npx react-native run-ios
```

### Smart Contracts Setup

#### 1. Install Sui CLI
```bash
cargo install --locked --git https://github.com/MystenLabs/sui.git --tag main sui
```

#### 2. Initialize Sui Client
```bash
sui client new-address ed25519
```

#### 3. Configure Network
```bash
# For testnet
sui client new-env --alias testnet --rpc https://fullnode.testnet.sui.io:443

# For mainnet
sui client new-env --alias mainnet --rpc https://fullnode.mainnet.sui.io:443
```

#### 4. Deploy Contracts
```bash
cd contracts
sui move build
sui client publish --gas-budget 100000000
```

#### 5. Update Package ID
Copy the package ID from the deployment output and update `backend/.env`:

```env
SUI_PACKAGE_ID=0x[your-package-id]
```

## Production Deployment

### Backend Deployment

#### Option 1: Docker
```bash
# Build Docker image
cd backend
docker build -t lovis-backend .

# Run container
docker run -p 3000:3000 --env-file .env lovis-backend
```

#### Option 2: Cloud Services
- **AWS**: Use ECS, Lambda, or EC2
- **Google Cloud**: Use Cloud Run or Compute Engine
- **Azure**: Use Container Instances or App Service

### Mobile App Deployment

#### Android
```bash
cd mobile/android
./gradlew assembleRelease
# APK will be in app/build/outputs/apk/release/
```

#### iOS
```bash
cd mobile/ios
xcodebuild -workspace LovisMobile.xcworkspace -scheme LovisMobile -configuration Release -destination generic/platform=iOS -archivePath LovisMobile.xcarchive archive
```

### Smart Contracts Deployment

#### Testnet Deployment
```bash
cd contracts
sui client switch --env testnet
sui move build
sui client publish --gas-budget 100000000
```

#### Mainnet Deployment
```bash
cd contracts
sui client switch --env mainnet
sui move build
sui client publish --gas-budget 100000000
```

## Environment Configuration

### Development Environment
- Sui testnet
- Local MongoDB and Redis
- Development API keys
- Debug logging enabled

### Staging Environment
- Sui testnet
- Cloud MongoDB and Redis
- Staging API keys
- Production-like configuration

### Production Environment
- Sui mainnet
- Production databases
- Production API keys
- Security hardening enabled

## Monitoring and Logging

### Backend Monitoring
- Application logs via Winston
- Performance metrics
- Error tracking
- Health check endpoints

### Blockchain Monitoring
- Transaction monitoring
- Gas usage tracking
- Smart contract events
- Network status

### Mobile App Monitoring
- Crash reporting
- Performance metrics
- User analytics
- Error tracking

## Security Considerations

### Backend Security
- HTTPS/TLS encryption
- Rate limiting
- Input validation
- SQL injection prevention
- CORS configuration

### Blockchain Security
- Smart contract audits
- Access control verification
- Gas optimization
- Upgrade mechanisms

### Mobile Security
- Certificate pinning
- Secure storage
- Code obfuscation
- Root/jailbreak detection

## Troubleshooting

### Common Issues

#### Backend Issues
- **Port already in use**: Change PORT in .env
- **Database connection failed**: Check MongoDB status
- **Redis connection failed**: Check Redis status

#### Mobile Issues
- **Metro bundler issues**: Clear cache with `npx react-native start --reset-cache`
- **iOS build issues**: Clean and rebuild with `cd ios && xcodebuild clean`
- **Android build issues**: Clean with `cd android && ./gradlew clean`

#### Smart Contract Issues
- **Build failures**: Check Move syntax and dependencies
- **Deployment failures**: Ensure sufficient gas and valid configuration
- **Transaction failures**: Check network status and gas limits

### Getting Help
- Check logs for error messages
- Verify environment configuration
- Ensure all services are running
- Check network connectivity

## Maintenance

### Regular Tasks
- Update dependencies
- Monitor system performance
- Backup databases
- Review security logs
- Update smart contracts if needed

### Updates
- Backend: `npm update` and test
- Mobile: Update dependencies and rebuild
- Smart contracts: Deploy new versions if needed

### Backup Strategy
- Database backups (daily)
- Smart contract state backups
- Configuration backups
- Code repository backups
