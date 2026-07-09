require("dotenv").config();

const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const bcrypt = require("bcryptjs");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;

const { db, initDb, now, fullName, ensureTapRecipes } = require("./db");
const { signToken, authRequired, requireRole } = require("./auth");
const { connectActiveMqtt, publishMessage, refreshSubscriptions, mqttStatus } = require("./mqttService");

initDb();

const app = express();
app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use(morgan("dev"));
app.use(passport.initialize());
app.use(express.static(path.join(__dirname, "..", "public")));

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value?.toLowerCase();
        if (!email) return done(new Error("Google profile without email"));
        const timestamp = now();
        const existing = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
        const firstName = profile.name?.givenName || profile.displayName?.split(" ")[0] || "Usuario";
        const lastName = profile.name?.familyName || profile.displayName?.split(" ").slice(1).join(" ");
        if (existing) {
          db.prepare(`
            UPDATE users
            SET google_id = ?, first_name = ?, last_name = ?, full_name = ?, updated_at = ?
            WHERE id = ?
          `).run(profile.id, firstName, lastName, fullName(firstName, lastName), timestamp, existing.id);
          return done(null, db.prepare("SELECT * FROM users WHERE id = ?").get(existing.id));
        }
        const result = db.prepare(`
          INSERT INTO users (email, full_name, first_name, last_name, phone, role, status, google_id, locale, created_at, updated_at)
          VALUES (?, ?, ?, ?, '', 'guest', 'active', ?, 'es', ?, ?)
        `).run(email, fullName(firstName, lastName), firstName, lastName, profile.id, timestamp, timestamp);
        return done(null, db.prepare("SELECT * FROM users WHERE id = ?").get(result.lastInsertRowid));
      } catch (error) {
        return done(error);
      }
    }
  ));
}

function getUserById(id) {
  return db.prepare(`
    SELECT id, email, full_name, first_name, last_name, phone, role, status, locale, created_at, updated_at
    FROM users WHERE id = ?
  `).get(id);
}

function allowedRolesFor(user) {
  return {
    super_user: ["super_user", "admin", "bartender", "guest"],
    admin: ["bartender", "guest"],
    bartender: [],
    guest: [],
  }[user.role] || [];
}

function visibleUsersFor(user) {
  if (user.role === "super_user") {
    return db.prepare(`
      SELECT u.*, GROUP_CONCAT(d.name, ', ') AS assigned_devices
      FROM users u
      LEFT JOIN user_device_access uda ON uda.user_id = u.id
      LEFT JOIN devices d ON d.id = uda.device_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `).all();
  }
  if (user.role === "admin") {
    return db.prepare(`
      SELECT u.*, GROUP_CONCAT(d.name, ', ') AS assigned_devices
      FROM users u
      LEFT JOIN user_device_access uda ON uda.user_id = u.id
      LEFT JOIN devices d ON d.id = uda.device_id
      WHERE u.role IN ('bartender','guest')
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `).all();
  }
  return [];
}

function visibleApprovalsFor(user) {
  if (user.role === "super_user") {
    return db.prepare(`
      SELECT ar.*, u.full_name AS requested_by_name
      FROM approval_requests ar
      LEFT JOIN users u ON u.id = ar.requested_by_user_id
      ORDER BY CASE ar.status WHEN 'pending' THEN 0 ELSE 1 END, ar.created_at DESC
    `).all();
  }
  if (user.role === "admin") {
    return db.prepare(`
      SELECT ar.*, u.full_name AS requested_by_name
      FROM approval_requests ar
      LEFT JOIN users u ON u.id = ar.requested_by_user_id
      WHERE ar.requested_role IN ('bartender','guest')
      ORDER BY CASE ar.status WHEN 'pending' THEN 0 ELSE 1 END, ar.created_at DESC
    `).all();
  }
  return [];
}

function getAccessibleDevices(user) {
  if (user.role === "super_user") {
    return db.prepare("SELECT * FROM devices ORDER BY name").all();
  }
  if (user.role === "admin" || user.role === "bartender") {
    return db.prepare(`
      SELECT d.*
      FROM devices d
      INNER JOIN user_device_access uda ON uda.device_id = d.id
      WHERE uda.user_id = ?
      ORDER BY d.name
    `).all(user.id);
  }
  return [];
}

function hasAssignedDevice(userId, deviceId) {
  return !!db.prepare(`
    SELECT 1
    FROM user_device_access
    WHERE user_id = ? AND device_id = ?
    LIMIT 1
  `).get(Number(userId), Number(deviceId));
}

function canAccessDevice(user, deviceId) {
  if (!user || !deviceId) return false;
  if (user.role === "super_user") return true;
  return hasAssignedDevice(user.id, deviceId);
}

function canEditRecipes(user, deviceId) {
  if (!user || !deviceId) return false;
  if (user.role === "super_user") return true;
  if (user.role === "admin") return hasAssignedDevice(user.id, deviceId);
  return false;
}

function clampRecipeValue(value, min = 0, max = 99) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return min;
  return Math.min(max, Math.max(min, Math.round(numeric)));
}

function recipeBagFromTap(tap) {
  return {
    slot: Math.max(0, Number(tap.tap_number) - 1),
    kind: "mbb",
    mixing_ratio: clampRecipeValue(tap.mbb_percent, 0, 25) * 100,
    abv: clampRecipeValue(tap.alcohol_percent, 0, 10) * 100,
    redihop_bv: clampRecipeValue(tap.d_hops_percent, 0, 10) * 100,
    na_redihop_bv: clampRecipeValue(tap.na_d_hops_percent, 0, 10) * 100,
  };
}

function recipePayloadFromTap(tap) {
  return { bags: [recipeBagFromTap(tap)] };
}

function resolveRecipePublishTopic(device) {
  if (!device) return "";
  if (String(device.recipe_publish_topic || "").trim()) return String(device.recipe_publish_topic).trim();
  if (String(device.code || "").toUpperCase() === "SBT" && process.env.AWS_IOT_TX_TOPIC) {
    return String(process.env.AWS_IOT_TX_TOPIC).trim();
  }
  return "";
}

function resolveAlcoholPurityPublishTopic(device) {
  if (!device) return "";
  if (String(device.alcohol_purity_publish_topic || "").trim()) return String(device.alcohol_purity_publish_topic).trim();
  return resolveRecipePublishTopic(device);
}

function alcoholPurityPayload(device, concentrationPercent) {
  return {
    bags: [
      {
        slot: 5,
        kind: "additive",
        concentration_vbv: clampRecipeValue(concentrationPercent || 0, 0, 99) * 100,
        volume_ml: Math.max(1, Number(device?.alcohol_purity_volume_ml || 4000)),
      },
    ],
  };
}

function getDeviceTapRecipes(deviceId) {
  ensureTapRecipes(deviceId);
  return db.prepare("SELECT * FROM tap_recipes WHERE device_id = ? ORDER BY tap_number").all(deviceId);
}

function getDevicesWithDetails(user) {
  return getAccessibleDevices(user).map((device) => ({
    ...device,
    thresholds: db.prepare("SELECT * FROM thresholds WHERE device_id = ?").get(device.id),
    tap_recipes: getDeviceTapRecipes(device.id),
    assigned_users: db.prepare(`
      SELECT u.id, u.full_name, u.email, u.role
      FROM user_device_access uda
      INNER JOIN users u ON u.id = uda.user_id
      WHERE uda.device_id = ?
      ORDER BY u.full_name
    `).all(device.id),
  }));
}

function visibleTicketsFor(user) {
  if (user.role === "super_user") {
    return db.prepare(`
      SELECT
        t.*,
        u.full_name AS user_name,
        d.name AS device_name,
        assignee.full_name AS assigned_to_name,
        assigner.full_name AS assigned_by_name,
        completer.full_name AS completed_by_name,
        CASE
          WHEN t.status = 'resolved' AND t.completed_by_user_id IS NOT NULL AND t.completed_notified_at IS NULL THEN 1
          ELSE 0
        END AS needs_super_notification
      FROM tickets t
      INNER JOIN users u ON u.id = t.user_id
      LEFT JOIN devices d ON d.id = t.device_id
      LEFT JOIN users assignee ON assignee.id = t.assigned_to_user_id
      LEFT JOIN users assigner ON assigner.id = t.assigned_by_user_id
      LEFT JOIN users completer ON completer.id = t.completed_by_user_id
      ORDER BY t.created_at DESC
    `).all();
  }
  return db.prepare(`
    SELECT
      t.*,
      u.full_name AS user_name,
      d.name AS device_name,
      assignee.full_name AS assigned_to_name,
      assigner.full_name AS assigned_by_name,
      completer.full_name AS completed_by_name,
      0 AS needs_super_notification
    FROM tickets t
    INNER JOIN users u ON u.id = t.user_id
    LEFT JOIN devices d ON d.id = t.device_id
    LEFT JOIN users assignee ON assignee.id = t.assigned_to_user_id
    LEFT JOIN users assigner ON assigner.id = t.assigned_by_user_id
    LEFT JOIN users completer ON completer.id = t.completed_by_user_id
    WHERE t.user_id = ? OR t.assigned_to_user_id = ?
    ORDER BY t.created_at DESC
  `).all(user.id, user.id);
}

function visibleMessageLibrary() {
  return db.prepare(`
    SELECT ml.*, u.full_name AS created_by_name
    FROM mqtt_message_library ml
    LEFT JOIN users u ON u.id = ml.created_by
    ORDER BY ml.updated_at DESC, ml.id DESC
  `).all();
}

function isSbtUser(user) {
  return String(user?.email || "").trim().toLowerCase() === "sbt@haspglobal.com";
}

function writeAuditLog(user, actionType, { topic = "", payload = null, details = "" } = {}) {
  if (!user || !isSbtUser(user)) return;
  const serializedPayload = payload == null
    ? ""
    : (typeof payload === "string" ? payload : JSON.stringify(payload));
  db.prepare(`
    INSERT INTO audit_logs (user_id, user_email, action_type, topic, payload, details, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    user.id || null,
    String(user.email).trim().toLowerCase(),
    actionType,
    topic || "",
    serializedPayload,
    details || "",
    now()
  );
}

function getSbtAuditLogs(limit = 100) {
  return db.prepare(`
    SELECT id, user_email, action_type, topic, payload, details, created_at
    FROM audit_logs
    WHERE user_email = 'sbt@haspglobal.com'
    ORDER BY created_at DESC, id DESC
    LIMIT ?
  `).all(Number(limit));
}

function getDashboardSummary(user) {
  const devices = getAccessibleDevices(user);
  const deviceIds = devices.map((device) => device.id);
  const alerts = deviceIds.length
    ? db.prepare(`SELECT * FROM alerts WHERE status = 'open' AND device_id IN (${deviceIds.map(() => "?").join(",")}) ORDER BY created_at DESC`).all(...deviceIds)
    : [];
  const approvals = visibleApprovalsFor(user);
  const users = visibleUsersFor(user);
  const tickets = visibleTicketsFor(user);
  return {
    user,
    kpis: {
      totalDevices: devices.length,
      activeDevices: devices.filter((d) => d.status === "online").length,
      alertsOpen: alerts.length,
      pendingApprovals: approvals.filter((item) => item.status === "pending").length,
      openTickets: tickets.filter((item) => !["closed", "resolved"].includes(item.status)).length,
    },
    devices,
    alerts,
    approvals,
    users,
    tickets,
    mqtt: {
      config: db.prepare(`
        SELECT id, name, endpoint, client_id, username, publish_topic, subscribe_topic, region, is_active, created_at, updated_at
        FROM mqtt_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1
      `).get(),
      status: mqttStatus(),
    },
  };
}

function createDeviceSupportRows(deviceId) {
  db.prepare(`
    INSERT OR IGNORE INTO thresholds (device_id, temp_min, temp_max, pressure_min, pressure_max, co2_low, offline_timeout_minutes, updated_at)
    VALUES (?, 0, 0, 0, 0, 0, 0, ?)
  `).run(deviceId, now());
  ensureTapRecipes(deviceId);
}

function parseDeviceUiConfig(value) {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value || {};
    return {
      top_image: parsed.top_image || "",
      tap_images: {
        1: parsed.tap_images?.[1] || parsed.tap_images?.["1"] || "",
        2: parsed.tap_images?.[2] || parsed.tap_images?.["2"] || "",
        3: parsed.tap_images?.[3] || parsed.tap_images?.["3"] || "",
        4: parsed.tap_images?.[4] || parsed.tap_images?.["4"] || "",
      },
    };
  } catch (error) {
    return { top_image: "", tap_images: { 1: "", 2: "", 3: "", 4: "" } };
  }
}

function sanitizeDeviceSegment(value) {
  return String(value || "device").toLowerCase().replace(/[^a-z0-9_-]+/g, "-");
}

function writeUiImageFile(deviceCode, slot, dataUrl, originalName = "") {
  const match = String(dataUrl || "").match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) throw new Error("Formato de imagen invalido");
  const mime = match[1].toLowerCase();
  const ext = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
  }[mime];
  if (!ext) throw new Error("Tipo de imagen no soportado");
  const fileDir = path.join(__dirname, "..", "public", "device-ui", sanitizeDeviceSegment(deviceCode));
  fs.mkdirSync(fileDir, { recursive: true });
  const baseName = sanitizeDeviceSegment(path.parse(originalName || `${slot}${ext}`).name || slot);
  const fileName = `${slot}-${baseName}-${Date.now()}${ext}`;
  const filePath = path.join(fileDir, fileName);
  fs.writeFileSync(filePath, Buffer.from(match[2], "base64"));
  return `/device-ui/${sanitizeDeviceSegment(deviceCode)}/${fileName}`;
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, time: now() });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const user = db.prepare("SELECT * FROM users WHERE email = ? AND status = 'active'").get((email || "").trim().toLowerCase());
  if (!user || !user.password_hash || !bcrypt.compareSync(password || "", user.password_hash)) {
    return res.status(401).json({ error: "Credenciales invalidas" });
  }
  writeAuditLog(user, "login", { details: "Inicio de sesión exitoso" });
  res.json({ token: signToken(user), user: getUserById(user.id) });
});

app.post("/api/public/register", (req, res) => {
  const { firstName, lastName, email, phone, password, requestedRole = "guest", notes = "" } = req.body || {};
  const normalizedEmail = (email || "").trim().toLowerCase();
  if (!firstName || !lastName || !normalizedEmail || !phone || !password || password.length < 8) {
    return res.status(400).json({ error: "Completa nombre, apellido, correo, telefono y contrasena" });
  }
  if (!["guest", "bartender"].includes(requestedRole)) {
    return res.status(400).json({ error: "Solo se permite solicitar rol invitado o bartender" });
  }
  if (db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail)) {
    return res.status(400).json({ error: "Ese correo ya existe" });
  }
  if (db.prepare("SELECT id FROM approval_requests WHERE email = ? AND status = 'pending'").get(normalizedEmail)) {
    return res.status(400).json({ error: "Ya hay una solicitud pendiente para ese correo" });
  }
  db.prepare(`
    INSERT INTO approval_requests (requested_role, first_name, last_name, email, phone, password_hash, status, notes, requested_by_user_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, NULL, ?)
  `).run(requestedRole, firstName.trim(), lastName.trim(), normalizedEmail, phone.trim(), bcrypt.hashSync(password, 10), notes.trim(), now());
  res.status(201).json({ ok: true });
});

app.get("/api/auth/google", (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(400).json({ error: "Google OAuth no configurado" });
  }
  return passport.authenticate("google", { scope: ["profile", "email"], session: false })(req, res, next);
});

app.get("/api/auth/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/?google=error" }),
  (req, res) => {
    const token = signToken(req.user);
    res.redirect(`/?token=${encodeURIComponent(token)}`);
  }
);

app.get("/api/dashboard", authRequired, (req, res) => {
  res.json(getDashboardSummary(getUserById(req.auth.sub)));
});

app.get("/api/users", authRequired, (req, res) => {
  res.json({ users: visibleUsersFor(getUserById(req.auth.sub)) });
});

app.post("/api/users", authRequired, requireRole("super_user", "admin"), (req, res) => {
  const me = getUserById(req.auth.sub);
  const { firstName, lastName, email, phone, role, password, deviceId = null } = req.body || {};
  const normalizedEmail = (email || "").trim().toLowerCase();
  if (!allowedRolesFor(me).includes(role)) {
    return res.status(403).json({ error: "No puedes asignar ese rol" });
  }
  if (!firstName || !lastName || !normalizedEmail || !phone || !password || password.length < 8) {
    return res.status(400).json({ error: "Faltan datos para crear el usuario" });
  }
  if (db.prepare("SELECT id FROM users WHERE email = ?").get(normalizedEmail)) {
    return res.status(400).json({ error: "Ese correo ya existe" });
  }
  if (db.prepare("SELECT id FROM approval_requests WHERE email = ? AND status = 'pending'").get(normalizedEmail)) {
    return res.status(400).json({ error: "Ese correo ya tiene una solicitud pendiente" });
  }
  const timestamp = now();
  const result = db.prepare(`
    INSERT INTO users (email, full_name, first_name, last_name, phone, role, status, password_hash, locale, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 'es', ?, ?, ?)
  `).run(
    normalizedEmail,
    fullName(firstName.trim(), lastName.trim()),
    firstName.trim(),
    lastName.trim(),
    phone.trim(),
    role,
    bcrypt.hashSync(password, 10),
    me.id,
    timestamp,
    timestamp
  );
  const newUserId = Number(result.lastInsertRowid);
  if (deviceId) {
    db.prepare("INSERT OR IGNORE INTO user_device_access (user_id, device_id, access_level) VALUES (?, ?, 'assigned')").run(newUserId, Number(deviceId));
  }
  res.status(201).json({ ok: true, user: getUserById(newUserId) });
});

app.get("/api/approvals", authRequired, requireRole("super_user", "admin"), (req, res) => {
  res.json({ approvals: visibleApprovalsFor(getUserById(req.auth.sub)) });
});

app.post("/api/approvals", authRequired, requireRole("super_user", "admin"), (req, res) => {
  const me = getUserById(req.auth.sub);
  const { firstName, lastName, email, phone, role, password, notes = "" } = req.body || {};
  const normalizedEmail = (email || "").trim().toLowerCase();
  if (!allowedRolesFor(me).includes(role)) {
    return res.status(403).json({ error: "No puedes solicitar ese rol" });
  }
  if (!firstName || !lastName || !normalizedEmail || !phone || !password || password.length < 8) {
    return res.status(400).json({ error: "Faltan datos para crear la solicitud" });
  }
  db.prepare(`
    INSERT INTO approval_requests (requested_role, first_name, last_name, email, phone, password_hash, status, notes, requested_by_user_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
  `).run(role, firstName.trim(), lastName.trim(), normalizedEmail, phone.trim(), bcrypt.hashSync(password, 10), notes.trim(), me.id, now());
  res.status(201).json({ ok: true });
});

app.post("/api/approvals/:id/approve", authRequired, requireRole("super_user", "admin"), (req, res) => {
  const me = getUserById(req.auth.sub);
  const approvalId = Number(req.params.id);
  const { deviceId = null } = req.body || {};
  const request = db.prepare("SELECT * FROM approval_requests WHERE id = ?").get(approvalId);
  if (!request || request.status !== "pending") {
    return res.status(404).json({ error: "Solicitud no encontrada" });
  }
  if (!allowedRolesFor(me).includes(request.requested_role) && me.role !== "super_user") {
    return res.status(403).json({ error: "No puedes aprobar este tipo de usuario" });
  }
  const timestamp = now();
  const result = db.prepare(`
    INSERT INTO users (email, full_name, first_name, last_name, phone, role, status, password_hash, locale, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?, 'es', ?, ?, ?)
  `).run(
    request.email,
    fullName(request.first_name, request.last_name),
    request.first_name,
    request.last_name,
    request.phone,
    request.requested_role,
    request.password_hash,
    me.id,
    timestamp,
    timestamp
  );
  const newUserId = Number(result.lastInsertRowid);
  if (deviceId) {
    db.prepare("INSERT OR IGNORE INTO user_device_access (user_id, device_id, access_level) VALUES (?, ?, 'assigned')").run(newUserId, Number(deviceId));
  }
  db.prepare("UPDATE approval_requests SET status = 'approved', reviewed_by_user_id = ?, reviewed_at = ? WHERE id = ?").run(me.id, timestamp, approvalId);
  res.json({ ok: true, user: getUserById(newUserId) });
});

app.post("/api/approvals/:id/reject", authRequired, requireRole("super_user", "admin"), (req, res) => {
  db.prepare("UPDATE approval_requests SET status = 'rejected', reviewed_by_user_id = ?, reviewed_at = ? WHERE id = ?").run(req.auth.sub, now(), Number(req.params.id));
  res.json({ ok: true });
});

app.get("/api/devices", authRequired, (req, res) => {
  res.json({ devices: getDevicesWithDetails(getUserById(req.auth.sub)) });
});

app.post("/api/devices", authRequired, requireRole("super_user"), (req, res) => {
  const me = getUserById(req.auth.sub);
  const {
    code,
    name,
    city,
    locationName,
    sendTopic,
    receiveTopic,
    recipePublishTopic = "",
    alcoholPurityPercent = 0,
    alcoholPurityPublishTopic = "",
    alcoholPurityVolumeMl = 4000,
    ownerUserId,
    messageConfig = null,
    uiConfig = null,
  } = req.body || {};
  if (!code || !name || !sendTopic || !receiveTopic) {
    return res.status(400).json({ error: "code, name, sendTopic y receiveTopic son obligatorios" });
  }
  const ownerId = Number(ownerUserId || me.id);
  const result = db.prepare(`
    INSERT INTO devices (code, name, city, location_name, topic, send_topic, receive_topic, recipe_publish_topic, alcohol_purity_percent, alcohol_purity_publish_topic, alcohol_purity_volume_ml, message_config, ui_config, status, mqtt_config_id, owner_user_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'offline', (SELECT id FROM mqtt_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1), ?, ?, ?)
  `).run(
    code.trim(),
    name.trim(),
    (city || "").trim(),
    (locationName || name).trim(),
    receiveTopic.trim(),
    sendTopic.trim(),
    receiveTopic.trim(),
    recipePublishTopic.trim(),
    clampRecipeValue(alcoholPurityPercent || 0, 0, 99),
    alcoholPurityPublishTopic.trim(),
    Math.max(1, Number(alcoholPurityVolumeMl || 4000)),
    messageConfig ? JSON.stringify(messageConfig) : null,
    uiConfig ? JSON.stringify(uiConfig) : null,
    ownerId,
    now(),
    now()
  );
  const deviceId = Number(result.lastInsertRowid);
  createDeviceSupportRows(deviceId);
  db.prepare("INSERT OR IGNORE INTO user_device_access (user_id, device_id, access_level) VALUES (?, ?, 'owner')").run(ownerId, deviceId);
  refreshSubscriptions();
  res.status(201).json({ deviceId });
});

app.put("/api/devices/:id", authRequired, requireRole("super_user"), (req, res) => {
  const deviceId = Number(req.params.id);
  const {
    code,
    name,
    city,
    locationName,
    sendTopic,
    receiveTopic,
    recipePublishTopic = "",
    alcoholPurityPercent = 0,
    alcoholPurityPublishTopic = "",
    alcoholPurityVolumeMl = 4000,
    ownerUserId,
    messageConfig = null,
    uiConfig = null,
  } = req.body || {};
  db.prepare(`
    UPDATE devices
    SET code = ?, name = ?, city = ?, location_name = ?, topic = ?, send_topic = ?, receive_topic = ?, recipe_publish_topic = ?, alcohol_purity_percent = ?, alcohol_purity_publish_topic = ?, alcohol_purity_volume_ml = ?, message_config = ?, ui_config = ?, owner_user_id = ?, updated_at = ?
    WHERE id = ?
  `).run(
    code,
    name,
    city || "",
    locationName || name,
    receiveTopic,
    sendTopic,
    receiveTopic,
    recipePublishTopic || "",
    clampRecipeValue(alcoholPurityPercent || 0, 0, 99),
    alcoholPurityPublishTopic || "",
    Math.max(1, Number(alcoholPurityVolumeMl || 4000)),
    messageConfig ? JSON.stringify(messageConfig) : null,
    uiConfig ? JSON.stringify(uiConfig) : null,
    Number(ownerUserId),
    now(),
    deviceId
  );
  db.prepare("INSERT OR IGNORE INTO user_device_access (user_id, device_id, access_level) VALUES (?, ?, 'owner')").run(Number(ownerUserId), deviceId);
  refreshSubscriptions();
  res.json({ ok: true });
});

app.put("/api/devices/:id/ui-config", authRequired, requireRole("super_user"), (req, res) => {
  const deviceId = Number(req.params.id);
  const { uiConfig = null } = req.body || {};
  const device = db.prepare("SELECT id FROM devices WHERE id = ?").get(deviceId);
  if (!device) {
    return res.status(404).json({ error: "Equipo no encontrado" });
  }
  db.prepare(`
    UPDATE devices
    SET ui_config = ?, updated_at = ?
    WHERE id = ?
  `).run(uiConfig ? JSON.stringify(uiConfig) : null, now(), deviceId);
  res.json({ ok: true });
});

app.post("/api/devices/:id/ui-image", authRequired, requireRole("super_user"), (req, res) => {
  const deviceId = Number(req.params.id);
  const { slot, dataUrl = "", filename = "" } = req.body || {};
  const device = db.prepare("SELECT id, code, ui_config FROM devices WHERE id = ?").get(deviceId);
  if (!device) {
    return res.status(404).json({ error: "Equipo no encontrado" });
  }
  if (!["top", "tap-1", "tap-2", "tap-3", "tap-4"].includes(String(slot || ""))) {
    return res.status(400).json({ error: "Slot de imagen invalido" });
  }
  const uiConfig = parseDeviceUiConfig(device.ui_config);
  if (slot === "top") {
    uiConfig.top_image = dataUrl ? writeUiImageFile(device.code, "top", dataUrl, filename) : "";
  } else {
    const tap = Number(String(slot).replace("tap-", ""));
    uiConfig.tap_images[tap] = dataUrl ? writeUiImageFile(device.code, `tap-${tap}`, dataUrl, filename) : "";
  }
  db.prepare(`
    UPDATE devices
    SET ui_config = ?, updated_at = ?
    WHERE id = ?
  `).run(JSON.stringify(uiConfig), now(), deviceId);
  res.json({ ok: true, uiConfig });
});

app.put("/api/devices/:id/taps", authRequired, requireRole("super_user", "admin"), async (req, res) => {
  const deviceId = Number(req.params.id);
  const me = getUserById(req.auth.sub);
  const { taps, activeTapNumber = 1, publishRecipe = false } = req.body || {};
  if (!canEditRecipes(me, deviceId)) {
    return res.status(403).json({ error: "No puedes modificar recetas de este equipo" });
  }
  if (!Array.isArray(taps) || taps.length !== 4) {
    return res.status(400).json({ error: "Debes enviar 4 grifos" });
  }
  ensureTapRecipes(deviceId);
  for (const tap of taps) {
    db.prepare(`
      UPDATE tap_recipes
      SET mbb_percent = ?, d_hops_percent = ?, alcohol_percent = ?, na_mbb_percent = ?, na_d_hops_percent = ?, updated_at = ?
      WHERE device_id = ? AND tap_number = ?
    `).run(
      clampRecipeValue(tap.mbb_percent || 0, 0, 25),
      clampRecipeValue(tap.d_hops_percent || 0, 0, 10),
      clampRecipeValue(tap.alcohol_percent || 0, 0, 10),
      clampRecipeValue(tap.na_mbb_percent || 0, 0, 25),
      clampRecipeValue(tap.na_d_hops_percent || 0, 0, 10),
      now(),
      deviceId,
      Number(tap.tap_number)
    );
  }
  const activeTap = taps.find((tap) => Number(tap.tap_number) === Number(activeTapNumber)) || taps[0];
  const device = db.prepare("SELECT id, code, name, send_topic, recipe_publish_topic FROM devices WHERE id = ?").get(deviceId);
  const recipePayload = activeTap ? recipePayloadFromTap(activeTap) : null;
  let publishStatus = null;
  const recipeTopic = resolveRecipePublishTopic(device);

  if (publishRecipe && activeTap && recipeTopic) {
    try {
      publishStatus = await publishMessage({
        topic: recipeTopic,
        payload: recipePayload,
        deviceId,
      });
      writeAuditLog(me, "recipe_publish", {
        topic: recipeTopic,
        payload: recipePayload,
        details: `Receta enviada para ${device?.name || device?.code || `equipo ${deviceId}`} · grifo ${Number(activeTapNumber)}`,
      });
    } catch (error) {
      return res.status(500).json({
        error: "La receta se guardó, pero falló el envío MQTT de prueba",
        recipePayload,
        publishError: error.message,
      });
    }
  }

  res.json({
    ok: true,
    recipePayload,
    activeTapNumber: Number(activeTapNumber),
    publishStatus,
    recipeTopic,
  });
});

app.put("/api/devices/:id/alcohol-purity", authRequired, requireRole("super_user", "admin"), async (req, res) => {
  const deviceId = Number(req.params.id);
  const me = getUserById(req.auth.sub);
  if (!canEditRecipes(me, deviceId)) {
    return res.status(403).json({ error: "No puedes modificar la concentración de alcohol de este equipo" });
  }
  const { alcoholPurityPercent = 0, publishAlcoholPurity = true } = req.body || {};
  const value = clampRecipeValue(alcoholPurityPercent || 0, 0, 99);
  const device = db.prepare("SELECT id, code, alcohol_purity_publish_topic, recipe_publish_topic, alcohol_purity_volume_ml FROM devices WHERE id = ?").get(deviceId);
  db.prepare(`
    UPDATE devices
    SET alcohol_purity_percent = ?, updated_at = ?
    WHERE id = ?
  `).run(value, now(), deviceId);
  const topic = resolveAlcoholPurityPublishTopic(device);
  const payload = alcoholPurityPayload(device, value);
  let publishStatus = null;
  if (publishAlcoholPurity && topic) {
    try {
      publishStatus = await publishMessage({
        topic,
        payload,
        deviceId,
      });
      writeAuditLog(me, "alcohol_purity_publish", {
        topic,
        payload,
        details: `Concentración de alcohol enviada para ${device?.code || `equipo ${deviceId}`}`,
      });
    } catch (error) {
      return res.status(500).json({
        error: "La concentración de alcohol se guardó, pero falló el envío MQTT",
        alcoholPurityPercent: value,
        payload,
        publishError: error.message,
      });
    }
  }
  res.json({ ok: true, alcoholPurityPercent: value, payload, publishStatus, topic });
});

app.post("/api/devices/:id/assign", authRequired, requireRole("super_user"), (req, res) => {
  const { userId } = req.body || {};
  db.prepare("INSERT OR IGNORE INTO user_device_access (user_id, device_id, access_level) VALUES (?, ?, 'assigned')").run(Number(userId), Number(req.params.id));
  res.json({ ok: true });
});

app.get("/api/mqtt/config", authRequired, requireRole("super_user"), (req, res) => {
  res.json({
    config: db.prepare(`
      SELECT id, name, endpoint, client_id, username, publish_topic, subscribe_topic, region, is_active, created_at, updated_at
      FROM mqtt_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1
    `).get(),
    status: mqttStatus(),
  });
});

app.post("/api/mqtt/config", authRequired, requireRole("super_user"), async (req, res) => {
  const { name, endpoint, clientId, username, password, publishTopic, subscribeTopic, region } = req.body || {};
  db.prepare("UPDATE mqtt_configs SET is_active = 0, updated_at = ? WHERE is_active = 1").run(now());
  db.prepare(`
    INSERT INTO mqtt_configs (name, endpoint, client_id, username, password, publish_topic, subscribe_topic, region, is_active, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `).run(name, endpoint, clientId, username || "", password || "", publishTopic || "", subscribeTopic || "", region || "", req.auth.sub, now(), now());
  res.json({ ok: true, status: await connectActiveMqtt() });
});

app.post("/api/mqtt/connect", authRequired, requireRole("super_user"), async (req, res) => {
  res.json(await connectActiveMqtt());
});

app.get("/api/mqtt/messages", authRequired, requireRole("super_user"), (req, res) => {
  res.json({
    messages: db.prepare(`
      SELECT m.*, d.name AS device_name
      FROM mqtt_messages m
      LEFT JOIN devices d ON d.id = m.device_id
      ORDER BY m.created_at DESC
      LIMIT 100
    `).all(),
    status: mqttStatus(),
  });
});

app.get("/api/mqtt/library", authRequired, requireRole("super_user"), (req, res) => {
  res.json({ templates: visibleMessageLibrary() });
});

app.get("/api/audit/sbt", authRequired, requireRole("super_user"), (req, res) => {
  res.json({ logs: getSbtAuditLogs(150) });
});

app.post("/api/mqtt/library", authRequired, requireRole("super_user"), (req, res) => {
  const { label, payload, description } = req.body || {};
  if (!label || !payload || !description) {
    return res.status(400).json({ error: "Completa etiqueta, mensaje y descripcion" });
  }
  const serializedPayload = typeof payload === "string" ? payload : JSON.stringify(payload);
  const timestamp = now();
  const result = db.prepare(`
    INSERT INTO mqtt_message_library (label, payload, description, created_by, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(label.trim(), serializedPayload, description.trim(), req.auth.sub, timestamp, timestamp);
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.put("/api/mqtt/library/:id", authRequired, requireRole("super_user"), (req, res) => {
  const { label, payload, description } = req.body || {};
  if (!label || !payload || !description) {
    return res.status(400).json({ error: "Completa etiqueta, mensaje y descripcion" });
  }
  const serializedPayload = typeof payload === "string" ? payload : JSON.stringify(payload);
  db.prepare(`
    UPDATE mqtt_message_library
    SET label = ?, payload = ?, description = ?, updated_at = ?
    WHERE id = ?
  `).run(label.trim(), serializedPayload, description.trim(), now(), Number(req.params.id));
  res.json({ ok: true });
});

app.delete("/api/mqtt/library/:id", authRequired, requireRole("super_user"), (req, res) => {
  db.prepare("DELETE FROM mqtt_message_library WHERE id = ?").run(Number(req.params.id));
  res.json({ ok: true });
});

app.post("/api/mqtt/publish", authRequired, requireRole("super_user"), async (req, res) => {
  const { topic, payload, deviceId } = req.body || {};
  const me = getUserById(req.auth.sub);
  const status = await publishMessage({ topic, payload, deviceId: deviceId ? Number(deviceId) : null });
  writeAuditLog(me, "mqtt_publish", {
    topic,
    payload,
    details: `Mensaje manual enviado${deviceId ? ` al equipo ${Number(deviceId)}` : ""}`,
  });
  res.json({ ok: true, status });
});

app.get("/api/tickets", authRequired, (req, res) => {
  res.json({ tickets: visibleTicketsFor(getUserById(req.auth.sub)) });
});

app.post("/api/tickets", authRequired, (req, res) => {
  const user = getUserById(req.auth.sub);
  const { deviceId = null, title, category, priority, description, assignedToUserId = null } = req.body || {};
  if (!title || !category || !priority || !description) {
    return res.status(400).json({ error: "Completa el ticket" });
  }
  const assigneeId = user.role === "super_user" && assignedToUserId ? Number(assignedToUserId) : null;
  const number = `T-${String(db.prepare("SELECT COUNT(*) AS count FROM tickets").get().count + 1).padStart(4, "0")}`;
  db.prepare(`
    INSERT INTO tickets (ticket_number, user_id, device_id, title, category, priority, status, description, assigned_to_user_id, assigned_by_user_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?)
  `).run(number, user.id, deviceId ? Number(deviceId) : null, title.trim(), category.trim(), priority, description.trim(), assigneeId, assigneeId ? user.id : null, now(), now());
  res.status(201).json({ ticketNumber: number });
});

app.put("/api/tickets/:id", authRequired, (req, res) => {
  const me = getUserById(req.auth.sub);
  const ticketId = Number(req.params.id);
  const ticket = db.prepare("SELECT * FROM tickets WHERE id = ?").get(ticketId);
  if (!ticket) {
    return res.status(404).json({ error: "Ticket no encontrado" });
  }
  const requestedStatus = req.body.status;
  if (me.role === "super_user") {
    db.prepare(`
      UPDATE tickets
      SET status = ?, completed_notified_at = CASE WHEN completed_by_user_id IS NOT NULL THEN COALESCE(completed_notified_at, ?) ELSE completed_notified_at END, updated_at = ?
      WHERE id = ?
    `).run(requestedStatus, now(), now(), ticketId);
    return res.json({ ok: true });
  }
  if (Number(ticket.assigned_to_user_id || 0) !== me.id || requestedStatus !== "resolved") {
    return res.status(403).json({ error: "Solo el usuario asignado puede marcar este ticket como completado" });
  }
  db.prepare(`
    UPDATE tickets
    SET status = 'resolved', completed_by_user_id = ?, completed_at = ?, completed_notified_at = NULL, updated_at = ?
    WHERE id = ?
  `).run(me.id, now(), now(), ticketId);
  res.json({ ok: true });
});

app.get("/api/bootstrap", (req, res) => {
  res.json({
    superUserEmail: "bryand.salamanca@haspglobal.com",
    defaultPassword: process.env.DEFAULT_SUPERUSER_PASSWORD || "HASP2026!",
  });
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  connectActiveMqtt().catch((error) => {
    console.error("MQTT startup connection failed:", error.message);
  });
  console.log(`HASP Cloud running on http://localhost:${port}`);
});
