// WN8 calculation for World of Tanks
// Based on the WN8 formula: https://wiki.wargaming.net/en/Player_Ratings_(WoT)

interface PlayerStats {
  battles: number;
  wins: number;
  damage_dealt: number;
  frags: number;
  spotted: number;
  dropped_capture_points: number;
  track_assisted_damage?: number;
  radio_assisted_damage?: number;
}

// Simplified expected values for overall account calculation
// These are approximate average values across all tanks
const EXPECTED_VALUES = {
  damage: 700,    // Average expected damage per battle
  frags: 0.85,    // Average expected kills per battle
  spots: 1.2,     // Average expected spots per battle
  defense: 0.8,   // Average expected defense points per battle
  winrate: 0.485, // Average expected win rate
};

function calculateRatio(actual: number, expected: number): number {
  if (expected === 0) return 0;
  return actual / expected;
}

export function calculateWN8(stats: PlayerStats): number {
  if (!stats || stats.battles === 0) return 0;

  // Calculate averages
  const avgDamage = stats.damage_dealt / stats.battles;
  const avgFrags = stats.frags / stats.battles;
  const avgSpots = stats.spotted / stats.battles;
  const avgDef = stats.dropped_capture_points / stats.battles;
  const winRate = stats.wins / stats.battles;

  // Calculate ratios
  const rDAMAGE = calculateRatio(avgDamage, EXPECTED_VALUES.damage);
  const rFRAG = calculateRatio(avgFrags, EXPECTED_VALUES.frags);
  const rSPOT = calculateRatio(avgSpots, EXPECTED_VALUES.spots);
  const rDEF = calculateRatio(avgDef, EXPECTED_VALUES.defense);
  const rWIN = calculateRatio(winRate, EXPECTED_VALUES.winrate);

  // Normalize ratios (cap and adjust)
  const rDAMAGEc = Math.max(0, (rDAMAGE - 0.22) / 0.78);
  const rFRAGc = Math.max(0, Math.min((rFRAG - 0.12) / 0.88, 2.5));
  const rSPOTc = Math.max(0, Math.min((rSPOT - 0.38) / 0.62, 2.0));
  const rDEFc = Math.max(0, Math.min((rDEF - 0.10) / 0.90, 2.0));
  const rWINc = Math.max(0, (rWIN - 0.71) / 0.29);

  // WN8 formula
  const wn8 = (
    980 * rDAMAGEc +
    210 * rDAMAGEc * rFRAGc +
    155 * rFRAGc * rSPOTc +
    75 * rDEFc * rFRAGc +
    145 * Math.min(1.8, rWINc)
  );

  return Math.round(wn8);
}

export function getWN8Color(wn8: number): string {
  if (wn8 >= 2450) return '#930FC6'; // Super Unicum
  if (wn8 >= 2050) return '#D042F3'; // Unicum
  if (wn8 >= 1650) return '#02C9B3'; // Great
  if (wn8 >= 1250) return '#318000'; // Good
  if (wn8 >= 900) return '#FFC71F';  // Average
  if (wn8 >= 600) return '#FE8900';  // Below Average
  if (wn8 >= 300) return '#FE0E00';  // Bad
  return '#930000'; // Very Bad
}

export function getWN8Rating(wn8: number): string {
  if (wn8 >= 2450) return 'Super Unicum';
  if (wn8 >= 2050) return 'Unicum';
  if (wn8 >= 1650) return 'Great';
  if (wn8 >= 1250) return 'Good';
  if (wn8 >= 900) return 'Average';
  if (wn8 >= 600) return 'Below Average';
  if (wn8 >= 300) return 'Bad';
  return 'Very Bad';
}

// WNX Expected values (50th percentile, lower than WN8's 75th percentile)
const WNX_EXPECTED_VALUES = {
  damage: 550,     // Lower expected damage (50th percentile)
  frags: 0.70,     // Lower expected kills
  spots: 0.95,     // Lower expected spots
  assist: 400,     // Expected assistance damage per battle
};

export function calculateWNX(stats: PlayerStats): number {
  if (!stats || stats.battles === 0) return 0;

  // Calculate averages
  const avgDamage = stats.damage_dealt / stats.battles;
  const avgFrags = stats.frags / stats.battles;
  const avgSpots = stats.spotted / stats.battles;

  // Calculate assistance damage (track + radio)
  const trackAssist = stats.track_assisted_damage || 0;
  const radioAssist = stats.radio_assisted_damage || 0;
  const avgAssist = (trackAssist + radioAssist) / stats.battles;

  // Calculate ratios
  const rDAMAGE = calculateRatio(avgDamage, WNX_EXPECTED_VALUES.damage);
  const rFRAG = calculateRatio(avgFrags, WNX_EXPECTED_VALUES.frags);
  const rSPOT = calculateRatio(avgSpots, WNX_EXPECTED_VALUES.spots);
  const rASSIST = calculateRatio(avgAssist, WNX_EXPECTED_VALUES.assist);

  // Normalize ratios (similar to WN8 but adjusted)
  const rDAMAGEc = Math.max(0, (rDAMAGE - 0.18) / 0.82);
  const rFRAGc = Math.max(0, Math.min((rFRAG - 0.10) / 0.90, 2.5));
  const rSPOTc = Math.max(0, Math.min((rSPOT - 0.30) / 0.70, 2.0));
  const rASSISTc = Math.max(0, Math.min((rASSIST - 0.15) / 0.85, 2.0));

  // WNX formula (similar to WN8 but with assistance instead of defense and winrate)
  // Adjusted weights to account for assistance damage
  const wnx = (
    900 * rDAMAGEc +
    250 * rDAMAGEc * rFRAGc +
    150 * rFRAGc * rSPOTc +
    200 * rASSISTc +
    100 * rASSISTc * rSPOTc
  );

  return Math.round(wnx);
}

// WNX uses the same color scale as WN8
export function getWNXColor(wnx: number): string {
  return getWN8Color(wnx);
}

export function getWNXRating(wnx: number): string {
  return getWN8Rating(wnx);
}
