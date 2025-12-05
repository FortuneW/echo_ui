#!/bin/bash

set -e

echo "Building echo_ui..."

# 构建前端
echo "Building frontend..."
cd "$(dirname "$0")"
npm install
npm run build

# 构建后端
echo "Building backend..."
cd src-tauri

cargo tauri build

echo "Build completed!"

echo "Executable location: src-tauri/target/release/echo_ui"
