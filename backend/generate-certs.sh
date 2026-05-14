#!/bin/bash
# generate-certs.sh
# Generates a self-signed SSL certificate for HTTPS development
# Run from the backend/ directory: bash generate-certs.sh

mkdir -p certs

echo "🔐 Generating self-signed SSL certificate for localhost..."

openssl req -x509 \
  -newkey rsa:4096 \
  -keyout certs/server.key \
  -out certs/server.cert \
  -days 365 \
  -nodes \
  -subj "/C=US/ST=Dev/L=Local/O=SecureVault/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

echo ""
echo "✅ SSL Certificate generated!"
echo "   Key:  backend/certs/server.key"
echo "   Cert: backend/certs/server.cert"
echo ""
echo "⚠️  Note: Your browser will warn about this self-signed certificate."
echo "   In Chrome: click 'Advanced' → 'Proceed to localhost (unsafe)'"
echo "   In Firefox: click 'Advanced' → 'Accept the Risk and Continue'"
