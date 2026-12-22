import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { join } from "path";
import * as schema from "./schema";

const DB_PATH = process.env.DB_PATH ?? join(import.meta.dir, "../../curated.db");

const sqlite = new Database(DB_PATH, { create: true });

// Enable WAL for better concurrent read performance
sqlite.run("PRAGMA journal_mode = WAL;");
sqlite.run("PRAGMA foreign_keys = ON;");

// Create the table here so the server and every script work on a fresh clone.
// Keep in step with schema.ts.
sqlite.run(`
  CREATE TABLE IF NOT EXISTS places (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    area TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    lat REAL NOT NULL DEFAULT 0,
    lng REAL NOT NULL DEFAULT 0,
    google_place_id TEXT,
    maps_path TEXT,
    photos TEXT NOT NULL DEFAULT '[]',
    google_rating REAL,
    total_ratings INTEGER,
    opening_hours TEXT NOT NULL DEFAULT '[]',
    website TEXT,
    instagram TEXT,
    curator_note TEXT,
    wfc_plugs TEXT NOT NULL DEFAULT 'limited',
    wfc_prayer_room INTEGER NOT NULL DEFAULT 0,
    wfc_noise_level TEXT NOT NULL DEFAULT 'moderate',
    wfc_parking TEXT NOT NULL DEFAULT 'none',
    wfc_wifi_available INTEGER NOT NULL DEFAULT 1,
    wfc_wifi_speed TEXT,
    wfc_wifi_password INTEGER NOT NULL DEFAULT 1,
    wfc_seating_types TEXT NOT NULL DEFAULT '[]',
    wfc_seating_capacity TEXT NOT NULL DEFAULT 'medium',
    wfc_time_limit_hours REAL,
    wfc_coffee_specialty INTEGER NOT NULL DEFAULT 0,
    wfc_non_coffee INTEGER NOT NULL DEFAULT 1,
    wfc_food INTEGER NOT NULL DEFAULT 0,
    wfc_menu_highlights TEXT NOT NULL DEFAULT '[]',
    wfc_price_range INTEGER NOT NULL DEFAULT 2,
    tags TEXT NOT NULL DEFAULT '[]',
    last_verified TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (current_timestamp),
    updated_at TEXT NOT NULL DEFAULT (current_timestamp)
  )
`);

export const db = drizzle(sqlite, { schema });
export { sqlite };
