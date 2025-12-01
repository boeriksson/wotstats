import { initializeDatabase, playerQueries } from './db';
import { calculateWN8, getWN8Color, getWN8Rating, calculateWNX, getWNXColor, getWNXRating } from './wn8';
import indexHtml from '../client/index.html';

// Initialize database on startup
initializeDatabase();

// Load environment variables
const WARGAMING_API_KEY = process.env.WARGAMING_API_KEY || 'demo';
const WOT_REGION = process.env.WOT_REGION || 'eu';
const WOT_API_BASE = `https://api.worldoftanks.${WOT_REGION}`;

Bun.serve({
  port: 3000,
  routes: {
    '/': indexHtml,

    // Search for player by nickname
    '/api/players/search': {
      GET: async (req) => {
        try {
          const url = new URL(req.url);
          const search = url.searchParams.get('nickname');

          if (!search) {
            return Response.json({ error: 'Nickname parameter is required' }, { status: 400 });
          }

          // Call Wargaming API
          const apiUrl = `${WOT_API_BASE}/wot/account/list/?application_id=${WARGAMING_API_KEY}&search=${encodeURIComponent(search)}`;
          const response = await fetch(apiUrl);
          const data = await response.json();

          if (data.status !== 'ok') {
            return Response.json({ error: 'Failed to search players' }, { status: 500 });
          }

          return Response.json(data.data || []);
        } catch (error) {
          console.error('Error searching players:', error);
          return Response.json({ error: 'Failed to search players' }, { status: 500 });
        }
      },
    },

    // Get player stats by account_id
    '/api/players/:id': {
      GET: async (req) => {
        try {
          const accountId = parseInt(req.params.id);

          // Check cache first
          const cached = playerQueries.getByAccountId(accountId);
          if (cached) {
            const age = Date.now() - new Date(cached.last_fetched).getTime();
            // Cache for 5 minutes
            if (age < 5 * 60 * 1000) {
              const cachedData = JSON.parse(cached.stats_data);
              const stats = cachedData.statistics?.all || {};
              const wn8 = calculateWN8(stats);
              const wnx = calculateWNX(stats);
              return Response.json({
                ...cachedData,
                nickname: cached.nickname,
                cached: true,
                wn8,
                wn8_color: getWN8Color(wn8),
                wn8_rating: getWN8Rating(wn8),
                wnx,
                wnx_color: getWNXColor(wnx),
                wnx_rating: getWNXRating(wnx),
              });
            }
          }

          // Fetch from API
          const apiUrl = `${WOT_API_BASE}/wot/account/info/?application_id=${WARGAMING_API_KEY}&account_id=${accountId}`;
          const response = await fetch(apiUrl);
          const data = await response.json();

          if (data.status !== 'ok' || !data.data || !data.data[accountId]) {
            return Response.json({ error: 'Player not found' }, { status: 404 });
          }

          const playerData = data.data[accountId];

          // Calculate WN8 and WNX
          const stats = playerData.statistics?.all || {};
          const wn8 = calculateWN8(stats);
          const wnx = calculateWNX(stats);

          // Fetch tank information for max damage tank
          let maxDamageTank = null;
          if (stats.max_damage_tank_id) {
            try {
              const tankUrl = `${WOT_API_BASE}/wot/encyclopedia/vehicles/?application_id=${WARGAMING_API_KEY}&tank_id=${stats.max_damage_tank_id}`;
              const tankResponse = await fetch(tankUrl);
              const tankData = await tankResponse.json();
              if (tankData.status === 'ok' && tankData.data && tankData.data[stats.max_damage_tank_id]) {
                const tank = tankData.data[stats.max_damage_tank_id];
                maxDamageTank = {
                  name: tank.name,
                  tier: tank.tier,
                  type: tank.type,
                  nation: tank.nation,
                };
              }
            } catch (error) {
              console.error('Error fetching tank info:', error);
            }
          }

          // Cache the result
          playerQueries.upsert(accountId, playerData.nickname, playerData);

          return Response.json({
            ...playerData,
            cached: false,
            wn8,
            wn8_color: getWN8Color(wn8),
            wn8_rating: getWN8Rating(wn8),
            wnx,
            wnx_color: getWNXColor(wnx),
            wnx_rating: getWNXRating(wnx),
            max_damage_tank: maxDamageTank,
          });
        } catch (error) {
          console.error('Error fetching player stats:', error);
          return Response.json({ error: 'Failed to fetch player stats' }, { status: 500 });
        }
      },
    },

    // Get recently viewed players
    '/api/players': {
      GET: () => {
        try {
          const players = playerQueries.getAll();
          return Response.json(players.map(p => ({
            account_id: p.account_id,
            nickname: p.nickname,
            last_fetched: p.last_fetched
          })));
        } catch (error) {
          console.error('Error fetching players:', error);
          return Response.json({ error: 'Failed to fetch players' }, { status: 500 });
        }
      },
    },
  },
  development: {
    hmr: true,
    console: true,
  }
});

console.log('Server started at http://localhost:3000');
console.log(`Using Wargaming API region: ${WOT_REGION}`);
