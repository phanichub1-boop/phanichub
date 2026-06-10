#!/bin/bash
set -e
# Deploy script for a Linux VPS (Namecheap VPS or similar)
# Usage: ssh user@server 'bash -s' < deploy.sh

APP_DIR=/var/www/phanichub/backend
BRANCH=${BRANCH:-main}

if [ ! -d "$APP_DIR" ]; then
  echo "Directory $APP_DIR does not exist. Create it and clone the repo first."
  exit 1
fi

cd "$APP_DIR"

# Fetch latest and checkout desired branch
git fetch origin
git checkout $BRANCH
git pull origin $BRANCH

# Install / update dependencies
npm install --production

# Start or reload via pm2
if command -v pm2 >/dev/null 2>&1; then
  pm2 startOrReload ecosystem.config.js --env production
  pm2 save
else
  echo "pm2 not found. Install pm2: npm install -g pm2"
  exit 1
fi

echo "Deployed branch $BRANCH to $APP_DIR"
