'use strict';

const express = require('express');
const authMiddleware = require('../middleware/auth');
const { supabaseAdmin } = require('../config/supabase');

const router = express.Router();
const TOTAL_SUPPLY = 10_000_000_000;
const SOURCE_LIMITS = Object.freeze({ play: 300, task: 50_000, checkin: 12_000, referral: 10_000 });

router.use(authMiddleware);

router.get('/status', async (req, res) => {
  try {
    const [{ data: pool, error: poolError }, { data: events, error: eventError }] = await Promise.all([
      supabaseAdmin.from('axlite_pool').select('total_supply,farmed').eq('id', 1).single(),
      supabaseAdmin.from('axlite_farm_events').select('amount').eq('user_id', req.userId)
    ]);
    if (poolError || eventError) {
      return res.status(503).json({ success: false, message: 'AXLITE pool is not initialized. Apply the latest Supabase migration.' });
    }
    const totalSupply = Number(pool.total_supply || TOTAL_SUPPLY);
    const farmed = Math.min(Number(pool.farmed || 0), totalSupply);
    const personalFarmed = (events || []).reduce((sum, event) => sum + Number(event.amount || 0), 0);
    return res.json({ success: true, pool: { totalSupply, farmed, remaining: Math.max(totalSupply - farmed, 0), personalFarmed, closed: farmed >= totalSupply } });
  } catch (error) {
    console.error('[airdrop/status]', error);
    return res.status(500).json({ success: false, message: 'Unable to load the AXLITE pool.' });
  }
});

router.post('/farm', async (req, res) => {
  try {
    const source = String(req.body.source || '').toLowerCase();
    const eventKey = String(req.body.eventKey || '').trim().slice(0, 120);
    const requestedAmount = Math.floor(Number(req.body.amount));
    const sourceLimit = SOURCE_LIMITS[source];
    if (!sourceLimit || !eventKey || !Number.isFinite(requestedAmount) || requestedAmount < 1 || requestedAmount > sourceLimit) {
      return res.status(400).json({ success: false, message: 'Invalid farming event.' });
    }
    const { data, error } = await supabaseAdmin.rpc('farm_axlite', { p_user_id: req.userId, p_source: source, p_event_key: eventKey, p_amount: requestedAmount });
    if (error) {
      console.error('[airdrop/farm]', error);
      return res.status(503).json({ success: false, message: 'AXLITE farming is temporarily unavailable.' });
    }
    return res.json({ success: true, pool: data });
  } catch (error) {
    console.error('[airdrop/farm]', error);
    return res.status(500).json({ success: false, message: 'Unable to record this farming event.' });
  }
});

module.exports = router;
