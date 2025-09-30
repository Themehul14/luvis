#!/bin/bash

# LUVIS Setup Script
echo "🚀 Setting up LUVIS - Web3 Dating App"

# Check if required tools are installed
check_requirements() {
    echo "📋 Checking requirements..."
    
    if ! command -v node &> /dev/null; then
        echo "❌ Node.js is not installed. Please install Node.js 18+ first."
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        echo "❌ npm is not installed. Please install npm first."
        exit 1
    fi
    
    if ! command -v sui &> /dev/null; then
        echo "⚠️  Sui CLI not found. Installing..."
        cargo install --locked --git https://github.com/MystenLabs/sui.git --tag main sui
    fi
    
    echo "✅ All requirements met!"
}

# Setup backend
setup_backend() {
    echo "🔧 Setting up backend..."
    cd backend
    
    # Install dependencies
    npm install
    
    # Copy environment file
    if [ ! -f .env ]; then
        cp env.example .env
        echo "📝 Created .env file. Please update with your configuration."
    fi
    
    cd ..
    echo "✅ Backend setup complete!"
}

# Setup mobile app
setup_mobile() {
    echo "📱 Setting up mobile app..."
    cd mobile
    
    # Install dependencies
    npm install
    
    # Install React Native CLI if not present
    if ! command -v react-native &> /dev/null; then
        npm install -g react-native-cli
    fi
    
    # Setup iOS dependencies (if on macOS)
    if [[ "$OSTYPE" == "darwin"* ]]; then
        cd ios && pod install && cd ..
    fi
    
    cd ..
    echo "✅ Mobile app setup complete!"
}

# Setup Sui contracts
setup_contracts() {
    echo "⛓️  Setting up Sui contracts..."
    cd contracts
    
    # Build contracts
    sui move build
    
    cd ..
    echo "✅ Contracts setup complete!"
}

# Create necessary directories
create_directories() {
    echo "📁 Creating directories..."
    mkdir -p backend/logs
    mkdir -p mobile/android/app/src/main/assets
    echo "✅ Directories created!"
}

# Main setup function
main() {
    echo "🎯 Starting LUVIS setup..."
    
    check_requirements
    create_directories
    setup_backend
    setup_mobile
    setup_contracts
    
    echo ""
    echo "🎉 LUVIS setup complete!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Update backend/.env with your configuration"
    echo "2. Deploy contracts to Sui testnet: cd contracts && sui client publish"
    echo "3. Update package IDs in backend/.env"
    echo "4. Start backend: cd backend && npm run dev"
    echo "5. Start mobile app: cd mobile && npm start"
    echo ""
    echo "🔗 Useful links:"
    echo "- Sui Documentation: https://docs.sui.io/"
    echo "- Walrus Protocol: https://docs.walrus.xyz/"
    echo "- Seal Protocol: https://docs.seal.xyz/"
    echo ""
}

# Run main function
main
