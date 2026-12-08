-- FreshKeep database (SQLite). Tables are created automatically by server.js
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT, email TEXT UNIQUE, role TEXT, ph TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY, storeId TEXT REFERENCES users(id), storeName TEXT,
  name TEXT, price REAL, qty INTEGER, expiry TEXT, ts INTEGER);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, itemId TEXT REFERENCES items(id), itemName TEXT,
  customerId TEXT REFERENCES users(id), customerName TEXT,
  storeId TEXT REFERENCES users(id), storeName TEXT,
  price REAL, mrp REAL, status TEXT, expiry TEXT, ts INTEGER,
  dName TEXT, dPhone TEXT, dAddress TEXT, dPin TEXT, payment TEXT, payStatus TEXT);
CREATE TABLE IF NOT EXISTS pantry (
  id TEXT PRIMARY KEY, ownerId TEXT REFERENCES users(id), name TEXT, expiry TEXT, ts INTEGER);
CREATE INDEX IF NOT EXISTS idx_items_store ON items(storeId);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customerId);
CREATE INDEX IF NOT EXISTS idx_orders_store ON orders(storeId);
CREATE INDEX IF NOT EXISTS idx_pantry_owner ON pantry(ownerId);
