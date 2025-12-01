import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

interface SearchResult {
  account_id: number;
  nickname: string;
}

interface TankInfo {
  name: string;
  tier: number;
  type: string;
  nation: string;
}

interface PlayerStats {
  account_id: number;
  nickname: string;
  created_at: number;
  updated_at: number;
  global_rating: number;
  wn8: number;
  wn8_color: string;
  wn8_rating: string;
  wnx: number;
  wnx_color: string;
  wnx_rating: string;
  max_damage_tank?: TankInfo | null;
  statistics: {
    all: {
      battles: number;
      wins: number;
      losses: number;
      damage_dealt: number;
      frags: number;
      survived_battles: number;
      xp: number;
      shots: number;
      hits: number;
      max_damage?: number;
      max_xp?: number;
      max_frags?: number;
    };
  };
  cached?: boolean;
}

interface RecentPlayer {
  account_id: number;
  nickname: string;
  last_fetched: string;
}

function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);
  const [recentPlayers, setRecentPlayers] = useState<RecentPlayer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchRecentPlayers();
  }, []);

  const fetchRecentPlayers = async () => {
    try {
      const response = await fetch('/api/players');
      const data = await response.json();
      setRecentPlayers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch recent players:', error);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setLoading(true);
    setError('');
    setSearchResults([]);

    try {
      const response = await fetch(`/api/players/search?nickname=${encodeURIComponent(searchTerm)}`);
      const data = await response.json();

      if (data.error) {
        setError(data.error);
      } else {
        setSearchResults(Array.isArray(data) ? data : []);
        if (data.length === 0) {
          setError('No players found');
        }
      }
    } catch (error) {
      console.error('Failed to search players:', error);
      setError('Failed to search players');
    } finally {
      setLoading(false);
    }
  };

  const loadPlayerStats = async (accountId: number) => {
    setLoading(true);
    setError('');
    setPlayerStats(null);

    try {
      const response = await fetch(`/api/players/${accountId}`);
      const data = await response.json();

      if (data.error) {
        setError(data.error);
      } else {
        setPlayerStats(data);
        setSearchResults([]);
        fetchRecentPlayers();
      }
    } catch (error) {
      console.error('Failed to load player stats:', error);
      setError('Failed to load player stats');
    } finally {
      setLoading(false);
    }
  };

  const calculateWinRate = (stats: PlayerStats) => {
    if (!stats.statistics?.all?.battles) return 0;
    return ((stats.statistics.all.wins / stats.statistics.all.battles) * 100).toFixed(2);
  };

  const calculateAvgDamage = (stats: PlayerStats) => {
    if (!stats.statistics?.all?.battles) return 0;
    return (stats.statistics.all.damage_dealt / stats.statistics.all.battles).toFixed(0);
  };

  const calculateHitRate = (stats: PlayerStats) => {
    if (!stats.statistics?.all?.shots) return 0;
    return ((stats.statistics.all.hits / stats.statistics.all.shots) * 100).toFixed(2);
  };

  const calculateSurvivalRate = (stats: PlayerStats) => {
    if (!stats.statistics?.all?.battles) return 0;
    return ((stats.statistics.all.survived_battles / stats.statistics.all.battles) * 100).toFixed(2);
  };

  return (
    <div className="container">
      <h1>World of Tanks Player Stats</h1>

      <form onSubmit={handleSearch} className="search-form">
        <input
          type="text"
          placeholder="Enter player nickname..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <div className="error">{error}</div>}

      {searchResults.length > 0 && (
        <div className="search-results">
          <h2>Search Results</h2>
          <ul>
            {searchResults.map((result) => (
              <li key={result.account_id}>
                <button onClick={() => loadPlayerStats(result.account_id)}>
                  {result.nickname}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {playerStats && (
        <div className="player-stats">
          <div className="player-header">
            <h2>{playerStats.nickname}</h2>
            {playerStats.cached && <span className="cached-badge">Cached</span>}
          </div>

          <div className="ratings-section">
            <div className="rating-card wn8-card" style={{ borderColor: playerStats.wn8_color }}>
              <div className="rating-label">WN8</div>
              <div className="rating-value" style={{ color: playerStats.wn8_color }}>
                {playerStats.wn8.toLocaleString()}
              </div>
              <div className="rating-description">{playerStats.wn8_rating}</div>
            </div>
            <div className="rating-card wnx-card" style={{ borderColor: playerStats.wnx_color }}>
              <div className="rating-label">WNX</div>
              <div className="rating-value" style={{ color: playerStats.wnx_color }}>
                {playerStats.wnx.toLocaleString()}
              </div>
              <div className="rating-description">{playerStats.wnx_rating}</div>
            </div>
            <div className="rating-card">
              <div className="rating-label">Global Rating</div>
              <div className="rating-value">{playerStats.global_rating.toLocaleString()}</div>
              <div className="rating-description">Wargaming Official</div>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{playerStats.statistics.all.battles.toLocaleString()}</div>
              <div className="stat-label">Battles</div>
            </div>

            <div className="stat-card highlight">
              <div className="stat-value">{calculateWinRate(playerStats)}%</div>
              <div className="stat-label">Win Rate</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{calculateAvgDamage(playerStats)}</div>
              <div className="stat-label">Avg Damage</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{playerStats.statistics.all.frags.toLocaleString()}</div>
              <div className="stat-label">Total Frags</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{calculateHitRate(playerStats)}%</div>
              <div className="stat-label">Hit Rate</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{calculateSurvivalRate(playerStats)}%</div>
              <div className="stat-label">Survival Rate</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{playerStats.statistics.all.wins.toLocaleString()}</div>
              <div className="stat-label">Wins</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{playerStats.statistics.all.losses.toLocaleString()}</div>
              <div className="stat-label">Losses</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{playerStats.statistics.all.xp.toLocaleString()}</div>
              <div className="stat-label">Total XP</div>
            </div>
          </div>

          {playerStats.statistics.all.max_damage && (
            <div className="max-stats-section">
              <h3>Personal Records</h3>
              <div className="max-stats-grid">
                <div className="max-stat-card highlight-damage">
                  <div className="max-stat-label">Highest Damage</div>
                  <div className="max-stat-value">{playerStats.statistics.all.max_damage.toLocaleString()}</div>
                  {playerStats.max_damage_tank && (
                    <div className="tank-info">
                      <div className="tank-name">{playerStats.max_damage_tank.name}</div>
                      <div className="tank-details">
                        Tier {playerStats.max_damage_tank.tier} • {playerStats.max_damage_tank.type.replace('Tank', '')}
                      </div>
                    </div>
                  )}
                </div>
                {playerStats.statistics.all.max_xp && (
                  <div className="max-stat-card">
                    <div className="max-stat-label">Highest XP</div>
                    <div className="max-stat-value">{playerStats.statistics.all.max_xp.toLocaleString()}</div>
                  </div>
                )}
                {playerStats.statistics.all.max_frags && (
                  <div className="max-stat-card">
                    <div className="max-stat-label">Most Kills</div>
                    <div className="max-stat-value">{playerStats.statistics.all.max_frags}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {recentPlayers.length > 0 && !playerStats && (
        <div className="recent-players">
          <h2>Recently Viewed</h2>
          <ul>
            {recentPlayers.map((player) => (
              <li key={player.account_id}>
                <button onClick={() => loadPlayerStats(player.account_id)}>
                  {player.nickname}
                </button>
                <span className="date">
                  {new Date(player.last_fetched).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
