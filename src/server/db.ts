import { Database } from "bun:sqlite";

// Initialize the database
export const db = new Database("wotstats.db");

// Enable foreign keys
db.run("PRAGMA foreign_keys = ON");

// Types
export interface Player {
  account_id: number;
  nickname: string;
  stats_data: string; // JSON string
  last_fetched: string;
}

// Initialize schema
export function initializeDatabase() {
  // Create players table to cache player data
  db.run(`
    CREATE TABLE IF NOT EXISTS players (
      account_id INTEGER PRIMARY KEY,
      nickname TEXT NOT NULL,
      stats_data TEXT NOT NULL,
      last_fetched DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log("✓ Database initialized successfully");
}

// Player queries
export const playerQueries = {
  getByAccountId(accountId: number): Player | null {
    const stmt = db.prepare('SELECT * FROM players WHERE account_id = ?');
    return stmt.get(accountId) as Player | null;
  },

  getByNickname(nickname: string): Player | null {
    const stmt = db.prepare('SELECT * FROM players WHERE nickname = ? COLLATE NOCASE');
    return stmt.get(nickname) as Player | null;
  },

  upsert(accountId: number, nickname: string, statsData: any) {
    const stmt = db.prepare(`
      INSERT INTO players (account_id, nickname, stats_data, last_fetched)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(account_id) DO UPDATE SET
        nickname = excluded.nickname,
        stats_data = excluded.stats_data,
        last_fetched = excluded.last_fetched
    `);
    return stmt.run(accountId, nickname, JSON.stringify(statsData));
  },

  getAll(): Player[] {
    const stmt = db.prepare('SELECT * FROM players ORDER BY last_fetched DESC');
    return stmt.all() as Player[];
  },
};

// Helper function to close database connection gracefully
export function closeDatabase() {
  db.close();
  console.log("✓ Database connection closed");
}

// Handle cleanup on process exit
process.on("SIGINT", () => {
  closeDatabase();
  process.exit(0);
});
