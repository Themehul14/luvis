#!/bin/bash

# LUVIS Environment Setup Script
echo "🚀 Setting up LUVIS environment configuration..."

# Create backend .env file
echo "📝 Creating backend environment file..."
cat > backend/.env << EOF
# Server Configuration
NODE_ENV=development
PORT=3000
CLIENT_URL=http://localhost:3000

# Supabase Configuration
SUPABASE_URL=https://kxbsgifmwjuproymctgm.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4YnNnaWZtd2p1cHJveW1jdGdtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkyMzg2MTUsImV4cCI6MjA3NDgxNDYxNX0.0SPjU6YaxsU61QLvnT6I-nUi5aRbwyW3air8rPWDP8M
SUPABASE_SERVICE_KEY=your-service-key-here

# Redis Configuration (optional for caching)
REDIS_URL=redis://localhost:6379

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Sui Blockchain Configuration
SUI_NETWORK=testnet
SUI_RPC_URL=https://fullnode.testnet.sui.io:443
SUI_PACKAGE_ID=0x0

# Walrus Protocol Configuration
WALRUS_URL=https://walrus.testnet.sui.io
WALRUS_API_KEY=your-walrus-api-key

# Seal Protocol Configuration
SEAL_URL=https://seal.testnet.sui.io
SEAL_API_KEY=your-seal-api-key

# Firebase Configuration (for push notifications)
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY=your-firebase-private-key
FIREBASE_CLIENT_EMAIL=your-firebase-client-email

# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Security Configuration
BCRYPT_ROUNDS=12
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload Configuration
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,video/mp4

# Logging Configuration
LOG_LEVEL=info
LOG_FILE=logs/app.log

# Database Configuration (if using external database)
DATABASE_URL=postgresql://user:password@localhost:5432/lovis

# Webhook Configuration
WEBHOOK_SECRET=your-webhook-secret

# Feature Flags
ENABLE_ANALYTICS=true
ENABLE_CRASH_REPORTING=true
ENABLE_PERFORMANCE_MONITORING=true
EOF

# Create mobile .env file
echo "📱 Creating mobile environment file..."
cat > mobile/.env << EOF
# Supabase Configuration
SUPABASE_URL=https://kxbsgifmwjuproymctgm.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4YnNnaWZtd2p1cHJveW1jdGdtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkyMzg2MTUsImV4cCI6MjA3NDgxNDYxNX0.0SPjU6YaxsU61QLvnT6I-nUi5aRbwyW3air8rPWDP8M

# Backend API Configuration
API_BASE_URL=http://localhost:3000/api

# Google OAuth Configuration
GOOGLE_WEB_CLIENT_ID=your-google-web-client-id

# Sui Blockchain Configuration
SUI_NETWORK=testnet
SUI_RPC_URL=https://fullnode.testnet.sui.io:443

# Walrus Protocol Configuration
WALRUS_URL=https://walrus.testnet.sui.io

# Seal Protocol Configuration
SEAL_URL=https://seal.testnet.sui.io

# Feature Flags
ENABLE_ANALYTICS=true
ENABLE_CRASH_REPORTING=true
EOF

echo "✅ Environment files created successfully!"
echo ""
echo "📋 Next steps:"
echo "1. Update the API keys in backend/.env and mobile/.env"
echo "2. Run the Supabase schema: docs/supabase-schema.sql"
echo "3. Start the development servers:"
echo "   - Backend: cd backend && npm run dev"
echo "   - Mobile: cd mobile && npm start"
echo ""
echo "🔑 Don't forget to:"
echo "- Configure your Google OAuth credentials"
echo "- Set up Firebase for push notifications"
echo "- Deploy your Sui smart contracts"
echo "- Configure Walrus and Seal protocols"
