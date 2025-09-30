#!/bin/bash

# LUVIS Deployment Script
echo "🚀 Deploying LUVIS - Web3 Dating App"

# Configuration
NETWORK=${1:-testnet}
ENVIRONMENT=${2:-development}

echo "📋 Deployment Configuration:"
echo "Network: $NETWORK"
echo "Environment: $ENVIRONMENT"

# Deploy Sui contracts
deploy_contracts() {
    echo "⛓️  Deploying Sui contracts to $NETWORK..."
    cd contracts
    
    # Build contracts first
    sui move build
    
    if [ $? -ne 0 ]; then
        echo "❌ Contract build failed!"
        exit 1
    fi
    
    # Deploy to network
    echo "📦 Publishing contracts..."
    sui client publish --gas-budget 100000000
    
    if [ $? -ne 0 ]; then
        echo "❌ Contract deployment failed!"
        exit 1
    fi
    
    # Extract package ID
    PACKAGE_ID=$(sui client publish --gas-budget 100000000 --json | jq -r '.objectChanges[0].objectId')
    
    if [ -z "$PACKAGE_ID" ]; then
        echo "❌ Failed to extract package ID!"
        exit 1
    fi
    
    echo "✅ Contracts deployed successfully!"
    echo "📦 Package ID: $PACKAGE_ID"
    
    # Update backend environment
    cd ../backend
    if [ -f .env ]; then
        sed -i.bak "s/SUI_PACKAGE_ID=.*/SUI_PACKAGE_ID=$PACKAGE_ID/" .env
        echo "✅ Updated backend .env with package ID"
    fi
    
    cd ..
}

# Build backend
build_backend() {
    echo "🔧 Building backend..."
    cd backend
    
    # Install dependencies
    npm install
    
    # Build TypeScript
    npm run build
    
    if [ $? -ne 0 ]; then
        echo "❌ Backend build failed!"
        exit 1
    fi
    
    echo "✅ Backend built successfully!"
    cd ..
}

# Deploy backend
deploy_backend() {
    echo "🚀 Deploying backend..."
    
    if [ "$ENVIRONMENT" = "production" ]; then
        echo "📦 Deploying to production..."
        # Add production deployment logic here
        # e.g., Docker, Kubernetes, cloud services
        echo "⚠️  Production deployment not configured yet"
    else
        echo "🔧 Starting development server..."
        cd backend
        npm run dev &
        BACKEND_PID=$!
        echo "✅ Backend started with PID: $BACKEND_PID"
        cd ..
    fi
}

# Build mobile app
build_mobile() {
    echo "📱 Building mobile app..."
    cd mobile
    
    # Install dependencies
    npm install
    
    if [ "$ENVIRONMENT" = "production" ]; then
        echo "📦 Building for production..."
        # Build Android APK
        cd android
        ./gradlew assembleRelease
        cd ..
        
        # Build iOS (if on macOS)
        if [[ "$OSTYPE" == "darwin"* ]]; then
            cd ios
            xcodebuild -workspace LovisMobile.xcworkspace -scheme LovisMobile -configuration Release -destination generic/platform=iOS -archivePath LovisMobile.xcarchive archive
            cd ..
        fi
        
        echo "✅ Mobile app built for production!"
    else
        echo "🔧 Starting development server..."
        npm start &
        MOBILE_PID=$!
        echo "✅ Mobile development server started with PID: $MOBILE_PID"
    fi
    
    cd ..
}

# Update configuration
update_config() {
    echo "⚙️  Updating configuration..."
    
    # Update mobile app configuration
    cd mobile
    if [ -f src/config/config.ts ]; then
        sed -i.bak "s/const API_BASE_URL = .*/const API_BASE_URL = 'http:\/\/localhost:3000\/api';/" src/config/config.ts
        echo "✅ Updated mobile app API configuration"
    fi
    cd ..
    
    echo "✅ Configuration updated!"
}

# Health check
health_check() {
    echo "🏥 Running health checks..."
    
    # Check backend health
    if command -v curl &> /dev/null; then
        echo "🔍 Checking backend health..."
        sleep 5
        curl -f http://localhost:3000/health > /dev/null 2>&1
        
        if [ $? -eq 0 ]; then
            echo "✅ Backend health check passed!"
        else
            echo "❌ Backend health check failed!"
        fi
    fi
    
    echo "✅ Health checks completed!"
}

# Main deployment function
main() {
    echo "🎯 Starting LUVIS deployment..."
    
    # Deploy contracts first
    deploy_contracts
    
    # Build and deploy backend
    build_backend
    deploy_backend
    
    # Build mobile app
    build_mobile
    
    # Update configuration
    update_config
    
    # Run health checks
    health_check
    
    echo ""
    echo "🎉 LUVIS deployment complete!"
    echo ""
    echo "📋 Deployment Summary:"
    echo "- Network: $NETWORK"
    echo "- Environment: $ENVIRONMENT"
    echo "- Backend: http://localhost:3000"
    echo "- Mobile: React Native Metro server running"
    echo ""
    echo "🔗 Useful endpoints:"
    echo "- Health check: http://localhost:3000/health"
    echo "- API docs: http://localhost:3000/api"
    echo ""
    echo "📱 Mobile app:"
    echo "- Android: npx react-native run-android"
    echo "- iOS: npx react-native run-ios"
    echo ""
}

# Handle script interruption
trap 'echo "❌ Deployment interrupted!"; exit 1' INT TERM

# Run main function
main
