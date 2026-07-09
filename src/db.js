const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");

const dataDir = path.join(__dirname, "..", "data");
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "hasp.sqlite"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

function now() {
  return new Date().toISOString();
}

function fullName(firstName, lastName) {
  return [firstName, lastName].filter(Boolean).join(" ").trim();
}

function hasColumn(table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((item) => item.name === column);
}

function ensureColumn(table, column, definition) {
  if (!hasColumn(table, column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function migrateRoleTables() {
  const usersSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()?.sql || "";
  if (usersSql && !usersSql.includes("bartender") && !usersSql.includes("guest")) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN;
      ALTER TABLE users RENAME TO users_old;
      CREATE TABLE users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL,
        first_name TEXT,
        last_name TEXT,
        phone TEXT,
        role TEXT NOT NULL CHECK(role IN ('super_user','admin','bartender','guest')),
        status TEXT NOT NULL DEFAULT 'active',
        password_hash TEXT,
        google_id TEXT UNIQUE,
        locale TEXT NOT NULL DEFAULT 'es',
        created_by INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY(created_by) REFERENCES users(id)
      );
      INSERT INTO users (id, email, full_name, first_name, last_name, phone, role, status, password_hash, google_id, locale, created_by, created_at, updated_at)
      SELECT id, email, full_name, first_name, last_name, phone,
             CASE WHEN role = 'store_manager' THEN 'bartender' ELSE role END,
             status, password_hash, google_id, locale, created_by, created_at, updated_at
      FROM users_old;
      DROP TABLE users_old;
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }

  const approvalsSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'approval_requests'").get()?.sql || "";
  if (approvalsSql && !approvalsSql.includes("bartender") && !approvalsSql.includes("guest")) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      BEGIN;
      ALTER TABLE approval_requests RENAME TO approval_requests_old;
      CREATE TABLE approval_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        requested_role TEXT NOT NULL CHECK(requested_role IN ('super_user','admin','bartender','guest')),
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
        notes TEXT,
        requested_by_user_id INTEGER,
        reviewed_by_user_id INTEGER,
        created_at TEXT NOT NULL,
        reviewed_at TEXT,
        FOREIGN KEY(requested_by_user_id) REFERENCES users(id),
        FOREIGN KEY(reviewed_by_user_id) REFERENCES users(id)
      );
      INSERT INTO approval_requests (id, requested_role, first_name, last_name, email, phone, password_hash, status, notes, requested_by_user_id, reviewed_by_user_id, created_at, reviewed_at)
      SELECT id,
             CASE WHEN requested_role = 'store_manager' THEN 'bartender' ELSE requested_role END,
             first_name, last_name, email, phone, password_hash, status, notes, requested_by_user_id, reviewed_by_user_id, created_at, reviewed_at
      FROM approval_requests_old;
      DROP TABLE approval_requests_old;
      COMMIT;
      PRAGMA foreign_keys = ON;
    `);
  }
}

function rebuildTableWithSql(table, createSql, insertSql) {
  const currentSql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(table)?.sql || "";
  if (!currentSql.includes("users_old") && !currentSql.includes("devices_old_fix")) return;
  db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN;
    ALTER TABLE ${table} RENAME TO ${table}_old_fix;
    ${createSql}
    ${insertSql}
    DROP TABLE ${table}_old_fix;
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}

function repairUserForeignKeys() {
  rebuildTableWithSql(
    "mqtt_configs",
    `CREATE TABLE mqtt_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      client_id TEXT NOT NULL,
      username TEXT,
      password TEXT,
      publish_topic TEXT,
      subscribe_topic TEXT,
      region TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(created_by) REFERENCES users(id)
    );`,
    `INSERT INTO mqtt_configs (id, name, endpoint, client_id, username, password, publish_topic, subscribe_topic, region, is_active, created_by, created_at, updated_at)
     SELECT id, name, endpoint, client_id, username, password, publish_topic, subscribe_topic, region, is_active, created_by, created_at, updated_at
     FROM mqtt_configs_old_fix;`
  );

  rebuildTableWithSql(
    "devices",
    `CREATE TABLE devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      city TEXT,
      location_name TEXT,
      topic TEXT NOT NULL,
      send_topic TEXT,
      receive_topic TEXT,
      message_config TEXT,
      ui_config TEXT,
      status TEXT NOT NULL DEFAULT 'offline' CHECK(status IN ('online','warning','offline')),
      temperature REAL,
      pressure REAL,
      co2_level REAL,
      concentrate_level REAL,
      servings_today INTEGER NOT NULL DEFAULT 0,
      revenue_today INTEGER NOT NULL DEFAULT 0,
      active_hours REAL NOT NULL DEFAULT 0,
      uptime_30d REAL NOT NULL DEFAULT 0,
      last_seen_at TEXT,
      last_payload TEXT,
      mqtt_config_id INTEGER,
      owner_user_id INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(mqtt_config_id) REFERENCES mqtt_configs(id),
      FOREIGN KEY(owner_user_id) REFERENCES users(id)
    );`,
    `INSERT INTO devices (id, code, name, city, location_name, topic, send_topic, receive_topic, message_config, status, temperature, pressure, co2_level, concentrate_level, servings_today, revenue_today, active_hours, uptime_30d, last_seen_at, last_payload, mqtt_config_id, owner_user_id, created_at, updated_at)
     SELECT id, code, name, city, location_name, topic, send_topic, receive_topic, message_config, status, temperature, pressure, co2_level, concentrate_level, servings_today, revenue_today, active_hours, uptime_30d, last_seen_at, last_payload, mqtt_config_id, owner_user_id, created_at, updated_at
     FROM devices_old_fix;`
  );

  rebuildTableWithSql(
    "user_device_access",
    `CREATE TABLE user_device_access (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      device_id INTEGER NOT NULL,
      access_level TEXT NOT NULL DEFAULT 'viewer',
      UNIQUE(user_id, device_id),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE
    );`,
    `INSERT INTO user_device_access (id, user_id, device_id, access_level)
     SELECT id, user_id, device_id, access_level
     FROM user_device_access_old_fix;`
  );

  rebuildTableWithSql(
    "approval_requests",
    `CREATE TABLE approval_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requested_role TEXT NOT NULL CHECK(requested_role IN ('super_user','admin','bartender','guest')),
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
      notes TEXT,
      requested_by_user_id INTEGER,
      reviewed_by_user_id INTEGER,
      created_at TEXT NOT NULL,
      reviewed_at TEXT,
      FOREIGN KEY(requested_by_user_id) REFERENCES users(id),
      FOREIGN KEY(reviewed_by_user_id) REFERENCES users(id)
    );`,
    `INSERT INTO approval_requests (id, requested_role, first_name, last_name, email, phone, password_hash, status, notes, requested_by_user_id, reviewed_by_user_id, created_at, reviewed_at)
     SELECT id, requested_role, first_name, last_name, email, phone, password_hash, status, notes, requested_by_user_id, reviewed_by_user_id, created_at, reviewed_at
     FROM approval_requests_old_fix;`
  );

  rebuildTableWithSql(
    "alerts",
    `CREATE TABLE alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id INTEGER NOT NULL,
      severity TEXT NOT NULL CHECK(severity IN ('critical','warning','info')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
      created_at TEXT NOT NULL,
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE
    );`,
    `INSERT INTO alerts (id, device_id, severity, title, message, status, created_at)
     SELECT id, device_id, severity, title, message, status, created_at
     FROM alerts_old_fix;`
  );

  rebuildTableWithSql(
    "thresholds",
    `CREATE TABLE thresholds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id INTEGER NOT NULL UNIQUE,
      temp_min REAL NOT NULL,
      temp_max REAL NOT NULL,
      pressure_min REAL NOT NULL,
      pressure_max REAL NOT NULL,
      co2_low REAL NOT NULL,
      offline_timeout_minutes INTEGER NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE
    );`,
    `INSERT INTO thresholds (id, device_id, temp_min, temp_max, pressure_min, pressure_max, co2_low, offline_timeout_minutes, updated_at)
     SELECT id, device_id, temp_min, temp_max, pressure_min, pressure_max, co2_low, offline_timeout_minutes, updated_at
     FROM thresholds_old_fix;`
  );

  rebuildTableWithSql(
    "mqtt_messages",
    `CREATE TABLE mqtt_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mqtt_config_id INTEGER,
      device_id INTEGER,
      direction TEXT NOT NULL CHECK(direction IN ('sent','received')),
      topic TEXT NOT NULL,
      payload TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      created_at TEXT NOT NULL,
      FOREIGN KEY(mqtt_config_id) REFERENCES mqtt_configs(id),
      FOREIGN KEY(device_id) REFERENCES devices(id)
    );`,
    `INSERT INTO mqtt_messages (id, mqtt_config_id, device_id, direction, topic, payload, status, created_at)
     SELECT id, mqtt_config_id, device_id, direction, topic, payload, status, created_at
     FROM mqtt_messages_old_fix;`
  );

  rebuildTableWithSql(
    "tickets",
    `CREATE TABLE tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_number TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      device_id INTEGER,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('low','medium','high','critical')),
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_review','resolved','closed')),
      description TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(device_id) REFERENCES devices(id)
    );`,
    `INSERT INTO tickets (id, ticket_number, user_id, device_id, title, category, priority, status, description, created_at, updated_at)
     SELECT id, ticket_number, user_id, device_id, title, category, priority, status, description, created_at, updated_at
     FROM tickets_old_fix;`
  );

  rebuildTableWithSql(
    "tap_recipes",
    `CREATE TABLE tap_recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id INTEGER NOT NULL,
      tap_number INTEGER NOT NULL CHECK(tap_number BETWEEN 1 AND 4),
      mbb_percent REAL NOT NULL DEFAULT 0,
      d_hops_percent REAL NOT NULL DEFAULT 0,
      alcohol_percent REAL NOT NULL DEFAULT 0,
      alcohol_purity_percent REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(device_id, tap_number),
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE
    );`,
    `INSERT INTO tap_recipes (id, device_id, tap_number, mbb_percent, d_hops_percent, alcohol_percent, alcohol_purity_percent, updated_at)
     SELECT id, device_id, tap_number, mbb_percent, d_hops_percent, alcohol_percent, alcohol_purity_percent, updated_at
     FROM tap_recipes_old_fix;`
  );
}

function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      first_name TEXT,
      last_name TEXT,
      phone TEXT,
      role TEXT NOT NULL CHECK(role IN ('super_user','admin','bartender','guest')),
      status TEXT NOT NULL DEFAULT 'active',
      password_hash TEXT,
      google_id TEXT UNIQUE,
      locale TEXT NOT NULL DEFAULT 'es',
      created_by INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS mqtt_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      client_id TEXT NOT NULL,
      username TEXT,
      password TEXT,
      publish_topic TEXT,
      subscribe_topic TEXT,
      region TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      city TEXT,
      location_name TEXT,
      topic TEXT NOT NULL,
      send_topic TEXT,
      receive_topic TEXT,
      message_config TEXT,
      status TEXT NOT NULL DEFAULT 'offline' CHECK(status IN ('online','warning','offline')),
      temperature REAL,
      pressure REAL,
      co2_level REAL,
      concentrate_level REAL,
      servings_today INTEGER NOT NULL DEFAULT 0,
      revenue_today INTEGER NOT NULL DEFAULT 0,
      active_hours REAL NOT NULL DEFAULT 0,
      uptime_30d REAL NOT NULL DEFAULT 0,
      last_seen_at TEXT,
      last_payload TEXT,
      mqtt_config_id INTEGER,
      owner_user_id INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(mqtt_config_id) REFERENCES mqtt_configs(id),
      FOREIGN KEY(owner_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS user_device_access (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      device_id INTEGER NOT NULL,
      access_level TEXT NOT NULL DEFAULT 'viewer',
      UNIQUE(user_id, device_id),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id INTEGER NOT NULL,
      severity TEXT NOT NULL CHECK(severity IN ('critical','warning','info')),
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
      created_at TEXT NOT NULL,
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS thresholds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id INTEGER NOT NULL UNIQUE,
      temp_min REAL NOT NULL,
      temp_max REAL NOT NULL,
      pressure_min REAL NOT NULL,
      pressure_max REAL NOT NULL,
      co2_low REAL NOT NULL,
      offline_timeout_minutes INTEGER NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS mqtt_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mqtt_config_id INTEGER,
      device_id INTEGER,
      direction TEXT NOT NULL CHECK(direction IN ('sent','received')),
      topic TEXT NOT NULL,
      payload TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      created_at TEXT NOT NULL,
      FOREIGN KEY(mqtt_config_id) REFERENCES mqtt_configs(id),
      FOREIGN KEY(device_id) REFERENCES devices(id)
    );

    CREATE TABLE IF NOT EXISTS mqtt_message_library (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      payload TEXT NOT NULL,
      description TEXT NOT NULL,
      created_by INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT NOT NULL,
      action_type TEXT NOT NULL,
      topic TEXT,
      payload TEXT,
      details TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS approval_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requested_role TEXT NOT NULL CHECK(requested_role IN ('super_user','admin','bartender','guest')),
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
      notes TEXT,
      requested_by_user_id INTEGER,
      reviewed_by_user_id INTEGER,
      created_at TEXT NOT NULL,
      reviewed_at TEXT,
      FOREIGN KEY(requested_by_user_id) REFERENCES users(id),
      FOREIGN KEY(reviewed_by_user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_number TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      device_id INTEGER,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL CHECK(priority IN ('low','medium','high','critical')),
      status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_review','resolved','closed')),
      description TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(device_id) REFERENCES devices(id)
    );

    CREATE TABLE IF NOT EXISTS tap_recipes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id INTEGER NOT NULL,
      tap_number INTEGER NOT NULL CHECK(tap_number BETWEEN 1 AND 4),
      mbb_percent REAL NOT NULL DEFAULT 0,
      d_hops_percent REAL NOT NULL DEFAULT 0,
      alcohol_percent REAL NOT NULL DEFAULT 0,
      alcohol_purity_percent REAL NOT NULL DEFAULT 0,
      na_mbb_percent REAL NOT NULL DEFAULT 0,
      na_d_hops_percent REAL NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      UNIQUE(device_id, tap_number),
      FOREIGN KEY(device_id) REFERENCES devices(id) ON DELETE CASCADE
    );
  `);

  migrateRoleTables();
  repairUserForeignKeys();
  ensureColumn("users", "first_name", "TEXT");
  ensureColumn("users", "last_name", "TEXT");
  ensureColumn("users", "phone", "TEXT");
  ensureColumn("devices", "send_topic", "TEXT");
  ensureColumn("devices", "receive_topic", "TEXT");
  ensureColumn("devices", "recipe_publish_topic", "TEXT");
  ensureColumn("devices", "alcohol_purity_percent", "REAL NOT NULL DEFAULT 0");
  ensureColumn("devices", "alcohol_purity_publish_topic", "TEXT");
  ensureColumn("devices", "alcohol_purity_volume_ml", "INTEGER NOT NULL DEFAULT 4000");
  ensureColumn("devices", "last_payload", "TEXT");
  ensureColumn("devices", "message_config", "TEXT");
  ensureColumn("devices", "ui_config", "TEXT");
  ensureColumn("tickets", "assigned_to_user_id", "INTEGER");
  ensureColumn("tickets", "assigned_by_user_id", "INTEGER");
  ensureColumn("tickets", "completed_by_user_id", "INTEGER");
  ensureColumn("tickets", "completed_at", "TEXT");
  ensureColumn("tickets", "completed_notified_at", "TEXT");
  ensureColumn("tap_recipes", "na_mbb_percent", "REAL NOT NULL DEFAULT 0");
  ensureColumn("tap_recipes", "na_d_hops_percent", "REAL NOT NULL DEFAULT 0");

  seed();
  backfillUsers();
  backfillDeviceRecipeConfig();
  migrateDeviceTopics();
  removeDemoData();
  seedStarterDevices();
}

function backfillDeviceRecipeConfig() {
  const devices = db.prepare("SELECT id, code, recipe_publish_topic, alcohol_purity_percent, alcohol_purity_publish_topic, alcohol_purity_volume_ml FROM devices").all();
  for (const device of devices) {
    const updates = [];
    const values = [];
    if (!device.recipe_publish_topic && String(device.code || "").toUpperCase() === "SBT" && process.env.AWS_IOT_TX_TOPIC) {
      updates.push("recipe_publish_topic = ?");
      values.push(process.env.AWS_IOT_TX_TOPIC);
    }
    if ((device.alcohol_purity_percent == null || Number(device.alcohol_purity_percent) === 0)) {
      const firstPurity = db.prepare(`
        SELECT alcohol_purity_percent
        FROM tap_recipes
        WHERE device_id = ? AND alcohol_purity_percent > 0
        ORDER BY tap_number
        LIMIT 1
      `).get(device.id);
      if (firstPurity?.alcohol_purity_percent != null) {
        updates.push("alcohol_purity_percent = ?");
        values.push(Number(firstPurity.alcohol_purity_percent));
      }
    }
    if (!device.alcohol_purity_publish_topic && String(device.code || "").toUpperCase() === "SBT" && process.env.AWS_IOT_TX_TOPIC) {
      updates.push("alcohol_purity_publish_topic = ?");
      values.push(process.env.AWS_IOT_TX_TOPIC);
    }
    if (!Number(device.alcohol_purity_volume_ml || 0)) {
      updates.push("alcohol_purity_volume_ml = ?");
      values.push(4000);
    }
    if (updates.length) {
      values.push(device.id);
      db.prepare(`UPDATE devices SET ${updates.join(", ")} WHERE id = ?`).run(...values);
    }
  }
}

function backfillUsers() {
  const users = db.prepare("SELECT id, email, full_name, first_name, last_name, phone FROM users").all();
  for (const user of users) {
    const parts = (user.full_name || "").trim().split(/\s+/).filter(Boolean);
    const firstName = user.first_name || parts.slice(0, -1).join(" ") || parts[0] || "";
    const lastName = user.last_name || parts.slice(-1).join(" ") || "";
    const phone = user.phone || (user.email === "bryand.salamanca@haspglobal.com" ? "3104799639" : "");
    db.prepare(`
      UPDATE users
      SET first_name = ?, last_name = ?, full_name = ?, phone = ?, updated_at = ?
      WHERE id = ?
    `).run(firstName, lastName, fullName(firstName, lastName), phone, now(), user.id);
  }
}

function ensureDefaultUser({
  email,
  full_name,
  first_name,
  last_name,
  phone,
  role,
  password,
}) {
  const existing = db.prepare("SELECT id, password_hash FROM users WHERE email = ?").get(email);
  if (existing) {
    if (!existing.password_hash && password) {
      db.prepare(`
        UPDATE users
        SET password_hash = ?, updated_at = ?
        WHERE id = ?
      `).run(bcrypt.hashSync(password, 10), now(), existing.id);
    }
    return existing.id;
  }
  const timestamp = now();
  const result = db.prepare(`
    INSERT INTO users
    (email, full_name, first_name, last_name, phone, role, status, password_hash, locale, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 'es', ?, ?)
  `).run(
    email,
    full_name,
    first_name,
    last_name,
    phone,
    role,
    bcrypt.hashSync(password, 10),
    timestamp,
    timestamp
  );
  return Number(result.lastInsertRowid);
}

function seed() {
  ensureDefaultUser({
    email: "bryand.salamanca@haspglobal.com",
    full_name: "Bryand Salamanca",
    first_name: "Bryand",
    last_name: "Salamanca",
    phone: "3104799639",
    role: "super_user",
    password: process.env.DEFAULT_SUPERUSER_PASSWORD || "HASP2026!",
  });

  ensureDefaultUser({
    email: "sbt@haspglobal.com",
    full_name: "SBT Admin",
    first_name: "SBT",
    last_name: "Admin",
    phone: "",
    role: "admin",
    password: process.env.DEFAULT_SBT_ADMIN_PASSWORD || "12345",
  });
}

function seedStarterDevices() {
  const owner = db.prepare("SELECT id FROM users WHERE email = ?").get("bryand.salamanca@haspglobal.com");
  if (!owner) return;
  const starters = [
    {
      code: "SBT",
      name: "SBT",
      city: "Bogota",
      location_name: "Laboratorio HASP",
      send_topic: "hasp/SBT/cmd",
      receive_topic: "hasp/SBT/data",
    },
    {
      code: "SBT_DRAEFT",
      name: "SBT_draeft",
      city: "Bogota",
      location_name: "Laboratorio HASP",
      send_topic: "hasp/SBT_draeft/cmd",
      receive_topic: "hasp/SBT_draeft/data",
    },
  ];

  for (const starter of starters) {
    const existing = db.prepare("SELECT id FROM devices WHERE code = ?").get(starter.code);
    if (existing) {
      ensureTapRecipes(existing.id);
      db.prepare("INSERT OR IGNORE INTO user_device_access (user_id, device_id, access_level) VALUES (?, ?, 'owner')").run(owner.id, existing.id);
      continue;
    }
    const result = db.prepare(`
      INSERT INTO devices (code, name, city, location_name, topic, send_topic, receive_topic, status, owner_user_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'offline', ?, ?, ?)
    `).run(
      starter.code,
      starter.name,
      starter.city,
      starter.location_name,
      starter.receive_topic,
      starter.send_topic,
      starter.receive_topic,
      owner.id,
      now(),
      now()
    );
    const deviceId = Number(result.lastInsertRowid);
    ensureTapRecipes(deviceId);
    db.prepare(`
      INSERT OR IGNORE INTO thresholds (device_id, temp_min, temp_max, pressure_min, pressure_max, co2_low, offline_timeout_minutes, updated_at)
      VALUES (?, 0, 0, 0, 0, 0, 0, ?)
    `).run(deviceId, now());
    db.prepare("INSERT OR IGNORE INTO user_device_access (user_id, device_id, access_level) VALUES (?, ?, 'owner')").run(owner.id, deviceId);
  }
}

function migrateDeviceTopics() {
  const devices = db.prepare("SELECT id, topic, send_topic, receive_topic FROM devices").all();
  for (const device of devices) {
    const sendTopic = device.send_topic || device.topic || "";
    const receiveTopic = device.receive_topic || device.topic || "";
    db.prepare("UPDATE devices SET send_topic = ?, receive_topic = ?, updated_at = ? WHERE id = ?").run(sendTopic, receiveTopic, now(), device.id);
  }
}

function removeDemoData() {
  const demoEmails = ["camila.restrepo@haspglobal.com", "operaciones.lamar@haspglobal.com"];
  const demoDeviceCodes = ["DSP-001", "DSP-002", "DSP-003", "DSP-004", "DSP-005", "DSP-006"];
  const hasDemoDevices = db.prepare(`SELECT COUNT(*) AS count FROM devices WHERE code IN (${demoDeviceCodes.map(() => "?").join(",")})`).get(...demoDeviceCodes).count;
  if (hasDemoDevices > 0) {
    db.prepare(`DELETE FROM alerts WHERE device_id IN (SELECT id FROM devices WHERE code IN (${demoDeviceCodes.map(() => "?").join(",")}))`).run(...demoDeviceCodes);
    db.prepare(`DELETE FROM thresholds WHERE device_id IN (SELECT id FROM devices WHERE code IN (${demoDeviceCodes.map(() => "?").join(",")}))`).run(...demoDeviceCodes);
    db.prepare(`DELETE FROM mqtt_messages WHERE device_id IN (SELECT id FROM devices WHERE code IN (${demoDeviceCodes.map(() => "?").join(",")}))`).run(...demoDeviceCodes);
    db.prepare(`DELETE FROM tap_recipes WHERE device_id IN (SELECT id FROM devices WHERE code IN (${demoDeviceCodes.map(() => "?").join(",")}))`).run(...demoDeviceCodes);
    db.prepare(`DELETE FROM user_device_access WHERE device_id IN (SELECT id FROM devices WHERE code IN (${demoDeviceCodes.map(() => "?").join(",")}))`).run(...demoDeviceCodes);
    db.prepare(`DELETE FROM devices WHERE code IN (${demoDeviceCodes.map(() => "?").join(",")})`).run(...demoDeviceCodes);
  }
  db.prepare("DELETE FROM users WHERE email IN (?, ?)").run(...demoEmails);
  const demoConfigs = db.prepare("SELECT id FROM mqtt_configs WHERE endpoint = ?").all("wss://your-iot-endpoint.amazonaws.com/mqtt");
  for (const config of demoConfigs) {
    db.prepare("DELETE FROM mqtt_messages WHERE mqtt_config_id = ?").run(config.id);
    db.prepare("UPDATE devices SET mqtt_config_id = NULL WHERE mqtt_config_id = ?").run(config.id);
    db.prepare("DELETE FROM mqtt_configs WHERE id = ?").run(config.id);
  }
}

function ensureTapRecipes(deviceId) {
  for (let tap = 1; tap <= 4; tap += 1) {
    db.prepare(`
      INSERT OR IGNORE INTO tap_recipes (device_id, tap_number, mbb_percent, d_hops_percent, alcohol_percent, alcohol_purity_percent, na_mbb_percent, na_d_hops_percent, updated_at)
      VALUES (?, ?, 0, 0, 0, 0, 0, 0, ?)
    `).run(deviceId, tap, now());
  }
}

module.exports = {
  db,
  initDb,
  now,
  fullName,
  ensureTapRecipes,
};
