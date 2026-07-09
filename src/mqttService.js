const mqtt = require("mqtt");
const { mqtt: awsMqtt, iot } = require("aws-iot-device-sdk-v2");
const { IoTDataPlaneClient, PublishCommand } = require("@aws-sdk/client-iot-data-plane");
const { db, now } = require("./db");

let client = null;
let clientMode = null;
let activeConfigId = null;
let connected = false;
let connectPromise = null;

function getActiveMqttConfig() {
  return db.prepare("SELECT * FROM mqtt_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1").get();
}

function getRuntimeConfig() {
  const dbConfig = getActiveMqttConfig();
  if (dbConfig) {
    return {
      ...dbConfig,
      endpoint: process.env.AWS_IOT_ENDPOINT || dbConfig.endpoint,
      region: process.env.AWS_REGION || dbConfig.region || "",
    };
  }

  if (!process.env.AWS_IOT_ENDPOINT) return null;

  return {
    id: 0,
    name: "AWS IoT env",
    endpoint: process.env.AWS_IOT_ENDPOINT,
    client_id: `hasp-cloud-${process.pid}`,
    username: "",
    password: "",
    publish_topic: process.env.AWS_IOT_TX_TOPIC || "",
    subscribe_topic: process.env.AWS_IOT_RX_TOPIC || "",
    region: process.env.AWS_REGION || "",
  };
}

function saveMessage({ mqttConfigId, deviceId = null, direction, topic, payload, status }) {
  db.prepare(`
    INSERT INTO mqtt_messages (mqtt_config_id, device_id, direction, topic, payload, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(mqttConfigId || null, deviceId, direction, topic, typeof payload === "string" ? payload : JSON.stringify(payload), status, now());
}

function normalizeTopic(topic) {
  return (topic || "").trim();
}

function useAwsIoT(config) {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    (process.env.AWS_IOT_ENDPOINT || config?.endpoint)
  );
}

function isAwsEndpoint(endpoint) {
  return /\.iot\.[a-z0-9-]+\.amazonaws\.com$/i.test(String(endpoint || ""));
}

function getAwsHttpClient(config) {
  const endpoint = process.env.AWS_IOT_ENDPOINT || config?.endpoint;
  const region = process.env.AWS_REGION || config?.region;
  if (!endpoint || !region || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    return null;
  }
  return new IoTDataPlaneClient({
    region,
    endpoint: `https://${String(endpoint).replace(/^https?:\/\//i, "")}`,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      sessionToken: process.env.AWS_SESSION_TOKEN || undefined,
    },
  });
}

function getSubscriptionTopics(config) {
  const topics = new Set();
  if (!config) return [];

  if (config.subscribe_topic) {
    topics.add(normalizeTopic(config.subscribe_topic));
  }

  if (process.env.AWS_IOT_RX_TOPIC) {
    topics.add(normalizeTopic(process.env.AWS_IOT_RX_TOPIC));
  }

  const query = config.id
    ? `
      SELECT DISTINCT receive_topic
      FROM devices
      WHERE mqtt_config_id = ? AND COALESCE(receive_topic, '') <> ''
    `
    : `
      SELECT DISTINCT receive_topic
      FROM devices
      WHERE COALESCE(receive_topic, '') <> ''
    `;

  const rows = config.id
    ? db.prepare(query).all(config.id)
    : db.prepare(query).all();

  for (const row of rows) {
    topics.add(normalizeTopic(row.receive_topic));
  }

  return Array.from(topics).filter(Boolean);
}

function matchDeviceByTopic(topic) {
  return db.prepare(`
    SELECT *
    FROM devices
    WHERE receive_topic = ?
       OR topic = ?
       OR send_topic = ?
    LIMIT 1
  `).get(topic, topic, topic);
}

function parsePayload(payload) {
  if (typeof payload !== "string") return payload;
  try {
    return JSON.parse(payload);
  } catch (error) {
    return payload;
  }
}

function readPath(source, path) {
  if (!source || typeof source !== "object" || !path) return undefined;
  return String(path).split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), source);
}

function updateDeviceFromTelemetry(device, topic, rawPayload) {
  const payload = parsePayload(rawPayload);
  let config = null;
  try {
    config = device.message_config ? JSON.parse(device.message_config) : null;
  } catch (error) {
    config = null;
  }
  const updates = {
    status: device.status,
    temperature: device.temperature,
    pressure: device.pressure,
    co2_level: device.co2_level,
    concentrate_level: device.concentrate_level,
    servings_today: device.servings_today,
    revenue_today: device.revenue_today,
    active_hours: device.active_hours,
    uptime_30d: device.uptime_30d,
    last_seen_at: now(),
    last_payload: typeof rawPayload === "string" ? rawPayload : JSON.stringify(rawPayload),
  };

  if (payload && typeof payload === "object") {
    const map = config?.receiveMap || {};
    const pick = (directA, directB, mappedKey) => {
      if (mappedKey && map[mappedKey]) return readPath(payload, map[mappedKey]);
      return payload[directA] ?? payload[directB];
    };
    const status = pick("status", null, "status");
    const temperature = pick("temperature", null, "temperature");
    const pressure = pick("pressure", null, "pressure");
    const co2 = pick("co2Level", "co2_level", "co2Level");
    const concentrate = pick("concentrateLevel", "concentrate_level", "concentrateLevel");
    const servings = pick("servingsToday", "servings_today", "servingsToday");
    const revenue = pick("revenueToday", "revenue_today", "revenueToday");
    const activeHours = pick("activeHours", "active_hours", "activeHours");
    const uptime = pick("uptime30d", "uptime_30d", "uptime30d");
    const seenAt = pick("lastSeenAt", "last_seen_at", "lastSeenAt");

    if (status != null) updates.status = status;
    if (temperature != null) updates.temperature = Number(temperature);
    if (pressure != null) updates.pressure = Number(pressure);
    if (co2 != null) updates.co2_level = Number(co2);
    if (concentrate != null) updates.concentrate_level = Number(concentrate);
    if (servings != null) updates.servings_today = Number(servings);
    if (revenue != null) updates.revenue_today = Number(revenue);
    if (activeHours != null) updates.active_hours = Number(activeHours);
    if (uptime != null) updates.uptime_30d = Number(uptime);
    if (seenAt != null) updates.last_seen_at = seenAt;
  }

  db.prepare(`
    UPDATE devices
    SET status = ?,
        temperature = ?,
        pressure = ?,
        co2_level = ?,
        concentrate_level = ?,
        servings_today = ?,
        revenue_today = ?,
        active_hours = ?,
        uptime_30d = ?,
        last_seen_at = ?,
        last_payload = ?,
        updated_at = ?
    WHERE id = ?
  `).run(
    updates.status,
    updates.temperature,
    updates.pressure,
    updates.co2_level,
    updates.concentrate_level,
    updates.servings_today,
    updates.revenue_today,
    updates.active_hours,
    updates.uptime_30d,
    updates.last_seen_at,
    updates.last_payload,
    now(),
    device.id
  );

  if (payload && typeof payload === "object" && Array.isArray(payload.alerts)) {
    for (const alert of payload.alerts) {
      if (!alert?.title || !alert?.message) continue;
      db.prepare(`
        INSERT INTO alerts (device_id, severity, title, message, status, created_at)
        VALUES (?, ?, ?, ?, 'open', ?)
      `).run(device.id, alert.severity || "info", alert.title, alert.message, now());
    }
  }
}

function attachCommonListeners(config, messageHandler) {
  const topics = getSubscriptionTopics(config);
  if (topics.length > 0) {
    refreshSubscriptions().catch((error) => {
      saveMessage({
        mqttConfigId: config.id,
        direction: "received",
        topic: "system/error",
        payload: error.message,
        status: "error",
      });
    });
  }
  return messageHandler;
}

async function disconnectCurrentClient() {
  if (!client) return;
  try {
    if (clientMode === "aws") {
      await client.disconnect();
    } else {
      client.end(true);
    }
  } catch (error) {}
  client = null;
  clientMode = null;
  connected = false;
}

async function connectAwsIoT(config) {
  const endpoint = process.env.AWS_IOT_ENDPOINT || config.endpoint;
  const region = process.env.AWS_REGION || config.region;
  const clientId = config.client_id || `hasp-cloud-${Date.now()}`;
  if (!endpoint || !region || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    throw new Error("AWS IoT environment variables are incomplete");
  }

  const builder = iot.AwsIotMqttConnectionConfigBuilder.new_builder_for_websocket();
  builder.with_clean_session(false);
  builder.with_client_id(clientId);
  builder.with_endpoint(endpoint);
  builder.with_credentials(
    region,
    process.env.AWS_ACCESS_KEY_ID,
    process.env.AWS_SECRET_ACCESS_KEY,
    process.env.AWS_SESSION_TOKEN || undefined
  );

  const awsClient = new awsMqtt.MqttClient();
  const connection = awsClient.new_connection(builder.build());

  connection.on("connect", async () => {
    connected = true;
    attachCommonListeners(config, true);
  });

  connection.on("disconnect", () => {
    connected = false;
  });

  connection.on("interrupt", (error) => {
    connected = false;
    saveMessage({
      mqttConfigId: config.id,
      direction: "received",
      topic: "system/error",
      payload: error?.message || "AWS IoT connection interrupted",
      status: "error",
    });
  });

  connection.on("resume", async () => {
    connected = true;
    await refreshSubscriptions();
  });

  connection.on("error", (error) => {
    saveMessage({
      mqttConfigId: config.id,
      direction: "received",
      topic: "system/error",
      payload: error?.message || "AWS IoT connection error",
      status: "error",
    });
  });

  connection.on("message", (topic, payload) => {
    const body = Buffer.from(payload).toString();
    const device = matchDeviceByTopic(topic);
    if (device) {
      updateDeviceFromTelemetry(device, topic, body);
    }
    saveMessage({
      mqttConfigId: config.id,
      deviceId: device ? device.id : null,
      direction: "received",
      topic,
      payload: body,
      status: "received",
    });
  });

  await connection.connect();
  return connection;
}

function connectGenericMqtt(config) {
  return new Promise((resolve, reject) => {
    const genericClient = mqtt.connect(config.endpoint, {
      clientId: config.client_id,
      username: config.username || undefined,
      password: config.password || undefined,
      reconnectPeriod: 5000,
      connectTimeout: 8000,
      clean: true,
    });

    genericClient.on("connect", () => {
      connected = true;
      const topics = getSubscriptionTopics(config);
      if (topics.length > 0) {
        genericClient.subscribe(topics);
      }
      resolve(genericClient);
    });

    genericClient.on("message", (topic, message) => {
      const device = matchDeviceByTopic(topic);
      if (device) {
        updateDeviceFromTelemetry(device, topic, message.toString());
      }
      saveMessage({
        mqttConfigId: config.id,
        deviceId: device ? device.id : null,
        direction: "received",
        topic,
        payload: message.toString(),
        status: "received",
      });
    });

    genericClient.on("error", (error) => {
      connected = false;
      saveMessage({
        mqttConfigId: config.id,
        direction: "received",
        topic: "system/error",
        payload: error.message,
        status: "error",
      });
      reject(error);
    });

    genericClient.on("close", () => {
      connected = false;
    });
  });
}

async function connectActiveMqtt() {
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    const config = getRuntimeConfig();
    if (!config || !config.endpoint) return { connected: false, reason: "No active MQTT config" };

    if (isAwsEndpoint(config.endpoint) && !useAwsIoT(config)) {
      return { connected: false, reason: "AWS IoT credentials are missing", mode: "aws-iot" };
    }

    if (client && activeConfigId === config.id && connected) {
      return { connected: true, reason: "Already connected", mode: clientMode };
    }

    await disconnectCurrentClient();

    client = useAwsIoT(config)
      ? await connectAwsIoT(config)
      : await connectGenericMqtt(config);

    clientMode = useAwsIoT(config) ? "aws-iot" : "generic";
    activeConfigId = config.id;
    connected = true;

    return { connected: true, reason: "Connected", mode: clientMode };
  })();

  try {
    return await connectPromise;
  } finally {
    connectPromise = null;
  }
}

async function publishMessage({ topic, payload, deviceId = null }) {
  const config = getRuntimeConfig();
  if (!config) throw new Error("No active MQTT config");

  const body = typeof payload === "string" ? payload : JSON.stringify(payload);
  const awsHttpClient = isAwsEndpoint(config.endpoint) ? getAwsHttpClient(config) : null;

  if (awsHttpClient) {
    await awsHttpClient.send(new PublishCommand({
      topic,
      qos: 1,
      payload: Buffer.from(body),
    }));
    saveMessage({
      mqttConfigId: config.id,
      deviceId,
      direction: "sent",
      topic,
      payload: body,
      status: "sent",
    });
    return { queued: false, mode: "aws-iot-http" };
  }

  if (!client || !connected) {
    await connectActiveMqtt();
  }

  if (!client || !connected) {
    saveMessage({
      mqttConfigId: config.id,
      deviceId,
      direction: "sent",
      topic,
      payload: body,
      status: "queued",
    });
    return { queued: true, mode: clientMode || "disconnected" };
  }

  if (clientMode === "aws-iot") {
    await client.publish(topic, body, awsMqtt.QoS.AtLeastOnce);
  } else {
    await new Promise((resolve, reject) => {
      client.publish(topic, body, (error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }

  saveMessage({
    mqttConfigId: config.id,
    deviceId,
    direction: "sent",
    topic,
    payload: body,
    status: "sent",
  });
  return { queued: false, mode: clientMode };
}

async function refreshSubscriptions() {
  const config = getRuntimeConfig();
  if (!config || !client || !connected) return;
  const topics = getSubscriptionTopics(config);
  if (topics.length === 0) return;

  if (clientMode === "aws-iot") {
    for (const topic of topics) {
      await client.subscribe(topic, awsMqtt.QoS.AtLeastOnce);
    }
    return;
  }

  await new Promise((resolve, reject) => {
    client.subscribe(topics, (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function mqttStatus() {
  return {
    connected,
    activeConfigId,
    mode: clientMode || "none",
    usingAwsIoT: useAwsIoT(getRuntimeConfig()),
  };
}

module.exports = {
  getActiveMqttConfig,
  connectActiveMqtt,
  publishMessage,
  refreshSubscriptions,
  mqttStatus,
};
