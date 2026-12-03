// Expo's defaults detect the pnpm workspace (watch folders, node_modules lookup).
const { getDefaultConfig } = require('expo/metro-config')

module.exports = getDefaultConfig(__dirname)
