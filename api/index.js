require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

// Environment variable defaults
require('../backend/src/utils/jwtSecret').ensureJwtSecret();
process.env.JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
process.env.COIN_PRICE = process.env.COIN_PRICE || '10';

// API routes
const authRoutes        = require('../backend/src/routes/authRoutes');
const walletRoutes      = require('../backend/src/routes/walletRoutes');
const gameRoutes        = require('../backend/src/routes/gameRoutes');
const roomsRoutes       = require('../backend/src/routes/rooms-supabase');
const friendsRoutes     = require('../backend/src/routes/friends-supabase');
const marketplaceRoutes = require('../backend/src/routes/marketplace-supabase');
const chatRoutes        = require('../backend/src/routes/chat-supabase');
const transfersRoutes   = require('../backend/src/routes/transfers-supabase');
const usdtRoutes        = require('../backend/src/routes/usdt-supabase');
const matchmakingRoutes = require('../backend/src/routes/matchmaking');
const airdropRoutes     = require('../backend/src/routes/airdrop-supabase');
const profileRoutes     = require('../backend/src/routes/profile-supabase');
const messagesRoutes    = require('../backend/src/routes/messages');
const adminRoutes       = require('../backend/src/routes/admin');

const app = express();

// Middleware
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Register routes with both '/api' and root prefixes
const routes = [
  ['/auth', authRoutes],
  ['/wallet', walletRoutes],
  ['/games', gameRoutes],
  ['/rooms', roomsRoutes],
  ['/friends', friendsRoutes],
  ['/marketplace', marketplaceRoutes],
  ['/chat', chatRoutes],
  ['/transfers', transfersRoutes],
  ['/usdt', usdtRoutes],
  ['/matchmaking', matchmakingRoutes],
  ['/airdrop', airdropRoutes],
  ['/profile', profileRoutes],
  ['/messages', messagesRoutes],
  ['/admin', adminRoutes]
];

routes.forEach(([prefix, router]) => {
  app.use(`/api${prefix}`, router);
  app.use(prefix, router);
});

app.get(['/api/health', '/health'], (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, status: 'ok', service: 'arenax-vercel', build: (process.env.VERCEL_GIT_COMMIT_SHA || 'local').slice(0, 12) });
});

module.exports = app;
