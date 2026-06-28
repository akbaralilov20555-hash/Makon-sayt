import fs from "fs";
import path from "path";
import { Listing, User } from "@/types";
import { initialListings } from "@/data/listings";

const DB_DIR = path.join(process.cwd(), ".db");
const LISTINGS_FILE = path.join(DB_DIR, "listings.json");
const USERS_FILE = path.join(DB_DIR, "users.json");

function ensureDb() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(LISTINGS_FILE)) {
    writeJsonAtomic(LISTINGS_FILE, initialListings);
  }
  if (!fs.existsSync(USERS_FILE)) {
    writeJsonAtomic(USERS_FILE, []);
  }
}

/**
 * Writes JSON atomically: writes to a temp file then renames it over the
 * target. This avoids leaving a corrupted/partial file if the process is
 * interrupted mid-write, and avoids readers seeing a half-written file.
 */
function writeJsonAtomic(filePath: string, data: unknown) {
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmpPath, filePath);
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getListings(): Listing[] {
  ensureDb();
  return readJsonSafe<Listing[]>(LISTINGS_FILE, initialListings);
}

export function saveListings(listings: Listing[]) {
  ensureDb();
  writeJsonAtomic(LISTINGS_FILE, listings);
}

export function addListing(listing: Listing): Listing {
  const listings = getListings();
  listings.unshift(listing);
  saveListings(listings);
  return listing;
}

export function getListingById(id: string): Listing | undefined {
  return getListings().find((l) => l.id === id);
}

export function getUsers(): User[] {
  ensureDb();
  return readJsonSafe<User[]>(USERS_FILE, []);
}

export function saveUsers(users: User[]) {
  ensureDb();
  writeJsonAtomic(USERS_FILE, users);
}

export function addUser(user: User): User {
  const users = getUsers();
  users.push(user);
  saveUsers(users);
  return user;
}

export function findUserByEmail(email: string): User | undefined {
  return getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function findUserById(id: string): User | undefined {
  return getUsers().find((u) => u.id === id);
}

export function findUserByToken(token: string): User | undefined {
  if (!token) return undefined;
  return getUsers().find((u) => u.sessionToken === token);
}
