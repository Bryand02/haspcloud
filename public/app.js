(function () {
  const state = {
    token: localStorage.getItem("haspToken") || "",
    user: null,
    dashboard: null,
    users: [],
    approvals: [],
    devices: [],
    tickets: [],
    mqttMessages: [],
    templates: [],
    sbtAuditLogs: [],
    selectedDeviceId: null,
    selectedConsumptionDeviceId: null,
    editingDeviceId: null,
    editingTemplateId: null,
    activeTapNumber: 1,
    tapDrafts: {},
    visualDraft: null,
    settingsPanels: (() => {
      try {
        return {
          device: true,
          mqtt: true,
          recipe: true,
          visual: false,
          library: false,
          ...(JSON.parse(localStorage.getItem("haspSettingsPanels") || "{}") || {}),
        };
      } catch (error) {
        return { device: true, mqtt: true, recipe: true, visual: false, library: false };
      }
    })(),
  };

  const TEXT = {
    es: {
      loginTitle: "Inicia sesión en tu cuenta",
      loginSub: "Ingresa tus credenciales para acceder al panel",
      signIn: "Iniciar sesión",
      requestRemoved: "",
      superHint: "Acceso inicial: Super usuario",
      googleHint: "Google Login quedará habilitado cuando configures GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET.",
      hello: "Hola",
      live: "Gestión real de usuarios, equipos y MQTT",
      devices: "Equipos",
      users: "Usuarios",
      requests: "Solicitudes",
      mqttMessages: "Mensajes MQTT",
      tickets: "Tickets",
      registered: "Registrados",
      visibleRole: "Visibles para tu rol",
      pending: "Pendientes",
      received: "Recibidos",
      open: "Abiertos",
      realStatus: "Estado real de equipos",
      latestMqtt: "Últimos mensajes MQTT",
      latestTickets: "Tickets recientes",
      latestApprovals: "Solicitudes pendientes",
      noDevices: "No hay equipos registrados todavía.",
      noMessages: "Todavía no hay mensajes MQTT.",
      noApprovals: "No hay solicitudes pendientes.",
      noTickets: "No hay tickets registrados.",
      usersApprovals: "Usuarios y aprobaciones",
      usersApprovalsSub: "Creación directa de usuarios, aprobaciones y asignación de equipos",
      createInternalRequest: "Crear usuario",
      approvalInbox: "Solicitudes externas",
      approvedUsers: "Usuarios activos",
      firstName: "Nombre",
      lastName: "Apellido",
      email: "Correo",
      phone: "Teléfono",
      role: "Rol",
      temporaryPassword: "Contraseña temporal",
      notes: "Notas",
      saveRequest: "Guardar solicitud",
      createUser: "Crear usuario",
      approve: "Aprobar",
      reject: "Rechazar",
      noRequests: "No hay solicitudes registradas.",
      noVisibleUsers: "No hay usuarios visibles para este rol.",
      assignedDevices: "Equipos asignados",
      noAssignedDevices: "Sin equipos",
      settings: "Configuración",
      settingsSub: "Perfil, equipos, recetas, AWS MQTT y biblioteca",
      quickDevices: "Dispensadores",
      quickDevicesSub: "Selección rápida del equipo activo",
      myProfile: "Mi perfil",
      sbtPrivateLogs: "Bitácora privada de SBT",
      sbtPrivateLogsSub: "Solo visible para el super usuario. Registra inicio de sesión y mensajes enviados por sbt@haspglobal.com.",
      noSbtLogs: "Todavía no hay actividad registrada para SBT.",
      auditLogin: "Inicio de sesión",
      auditMqttPublish: "Mensaje manual MQTT",
      auditRecipePublish: "Envío de receta",
      auditAlcoholPurityPublish: "Envío de concentración de alcohol",
      auditDetails: "Detalle",
      mqttSummary: "Resumen MQTT",
      deviceManagement: "Gestión de equipos",
      newDevice: "Nuevo equipo",
      code: "ID / Código",
      visibleName: "Nombre visible",
      city: "Ciudad",
      location: "Ubicación",
      sendTopic: "Topic de envío",
      receiveTopic: "Topic de recepción",
      recipePublishTopic: "Topic de receta",
      alcoholPurityTopic: "Topic de concentración de alcohol",
      owner: "Responsable principal",
      editDevice: "Equipo a editar",
      selectDevice: "Selecciona un equipo",
      incomingMap: "Mapeo del mensaje recibido",
      saveDevice: "Guardar equipo",
      saveOk: "Guardado correctamente.",
      noDeviceSelected: "Selecciona un equipo para ver el detalle.",
      assignmentAndRecipe: "Asignación y receta por grifo",
      assignmentAndRecipeSub: "Selector físico de grifos y receta por porcentajes",
      assignUserToDevice: "Asignar usuario al equipo",
      assignDevice: "Asignar equipo",
      assignedUsers: "Usuarios ya asignados",
      noAssignedUsers: "Aún no hay usuarios asignados a este equipo.",
      physicalSelector: "Selector físico de grifos",
      tap: "Grifo",
      mbb: "MBB %",
      dhops: "D-hops %",
      alcohol: "Alcohol %",
      purity: "Concentración de alcohol %",
      saveRecipe: "Guardar receta",
      recipeSaved: "Receta guardada.",
      recipeTopicMissing: "La receta se guardó, pero este equipo no tiene topic de receta configurado.",
      recipeSentTo: "Receta enviada a",
      alcoholPurityGlobal: "Concentración de alcohol general",
      alcoholPurityGlobalSub: "Este valor aplica a todo el dispensador y se envía aparte de la receta por grifo.",
      alcoholConcentration: "Concentración de alcohol",
      bagVolumeMl: "Volumen de bolsa (ml)",
      bagVolumeFixed: "Volumen fijo del aditivo",
      saveAlcoholPurity: "Guardar concentración de alcohol",
      alcoholPuritySaved: "Concentración de alcohol guardada.",
      alcoholic: "Alcohólico",
      nonAlcoholic: "No alcohólico",
      mqttAndMessages: "AWS MQTT y mensajes",
      mqttAndMessagesSub: "Conexión principal, envío manual e historial",
      connectionName: "Nombre de conexión",
      endpoint: "Endpoint",
      clientId: "Client ID",
      region: "Región",
      username: "Usuario",
      password: "Password / token",
      publishBase: "Topic base de envío",
      subscribeBase: "Topic base de recepción",
      saveMqtt: "Guardar MQTT",
      connect: "Conectar",
      targetTopic: "Topic destino",
      payload: "Payload JSON",
      sendMessage: "Enviar mensaje",
      connected: "Conectado",
      disconnected: "Desconectado",
      library: "Biblioteca de mensajes",
      librarySub: "El super usuario puede crear, editar y eliminar. Los demás solo copian.",
      libraryLabel: "Mensaje",
      libraryMeaning: "Qué hace o qué significa",
      libraryPayload: "Payload",
      createTemplate: "Guardar en biblioteca",
      updateTemplate: "Actualizar mensaje",
      copy: "Copiar",
      edit: "Editar",
      remove: "Eliminar",
      visualEditor: "Editor gráfico",
      visualEditorSub: "Configura imágenes del selector físico por equipo",
      topImage: "Imagen superior",
      tapImage: "Imagen del grifo",
      uploadImage: "Cargar imagen",
      clearImage: "Quitar imagen",
      saveImage: "Guardar imagen",
      saveVisuals: "Guardar imágenes",
      visualsSaved: "Imágenes guardadas.",
      noLibrary: "No hay mensajes guardados en la biblioteca.",
      ticketsTitle: "Tickets",
      ticketsSub: "Todos pueden crear tickets. El super usuario ve y actualiza todos.",
      newTicket: "Nuevo ticket",
      ticketList: "Listado de tickets",
      assignedTo: "Dirigido a",
      markCompleted: "Marcar completado",
      assignedBy: "Asignado por",
      completedBy: "Completado por",
      pendingReviewNotice: "Notificación pendiente para super usuario",
      category: "Categoría",
      priority: "Prioridad",
      relatedDevice: "Equipo relacionado",
      description: "Descripción",
      createTicket: "Crear ticket",
      review: "En revisión",
      resolve: "Resolver",
      close: "Cerrar",
      noTicketRecords: "No hay tickets registrados.",
      equipment: "Equipos",
      consumption: "Consumo",
      profitability: "Rentabilidad",
      experience: "Experiencia de usuario",
      support: "Soporte",
      panelEquipment: "Operación de equipos",
      panelEquipmentSub: "Estado, tópicos, telemetría y receta activa",
      panelConsumption: "Consumo y producto",
      panelConsumptionSub: "Niveles y porciones solo desde telemetría real",
      panelProfit: "Rentabilidad",
      panelProfitSub: "Valores en cero hasta recibir revenue real",
      panelUx: "Experiencia de usuario",
      panelUxSub: "Actividad real de usuarios, tickets y solicitudes",
      noData: "Sin datos",
      noDevice: "Sin equipo",
      noPhone: "Sin registrar",
      status: "Estado",
      online: "online",
      warning: "warning",
      offline: "offline",
      sent: "enviado",
      receivedDir: "recibido",
      guest: "Invitado",
      bartender: "Bartender",
      admin: "Administrador",
      superUser: "Super usuario",
      copyDone: "Mensaje copiado al portapapeles.",
      actions: "Acciones",
      dhopsNonAlcoholic: "D-hops no alcohólico",
      dhopsNonAlcoholicSub: "Este valor aplica solo para la receta sin alcohol. El MBB usa el mismo valor configurado arriba.",
      sharedRecipeIntro: "MBB compartido para ambas recetas. Ajusta aquí la receta alcohólica y abajo el D-hops no alcohólico.",
      servedMlTitle: "ML servidos",
      servedMlSub: "Agua, agua carbonatada y grifos desde telemetría",
      concentrateRemainingTitle: "Concentrado restante",
      concentrateRemainingSub: "Bolsas por dispensador desde telemetría",
      water: "Agua",
      sparklingWater: "Agua carbonatada",
      liveTelemetry: "Telemetría en vivo",
      noTelemetryYet: "Aún no hay telemetría",
      show: "Mostrar",
      hide: "Ocultar",
    },
    en: {
      loginTitle: "Sign in to your account",
      loginSub: "Enter your credentials to access the dashboard",
      signIn: "Sign in",
      requestRemoved: "",
      superHint: "Initial access: Super user",
      googleHint: "Google Login will be available when you configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.",
      hello: "Hello",
      live: "Real management for users, devices and MQTT",
      devices: "Devices",
      users: "Users",
      requests: "Requests",
      mqttMessages: "MQTT messages",
      tickets: "Tickets",
      registered: "Registered",
      visibleRole: "Visible for your role",
      pending: "Pending",
      received: "Received",
      open: "Open",
      realStatus: "Real device status",
      latestMqtt: "Latest MQTT messages",
      latestTickets: "Recent tickets",
      latestApprovals: "Pending requests",
      noDevices: "There are no registered devices yet.",
      noMessages: "There are no MQTT messages yet.",
      noApprovals: "There are no pending requests.",
      noTickets: "There are no tickets yet.",
      usersApprovals: "Users and approvals",
      usersApprovalsSub: "Direct user creation, approvals and device assignment",
      createInternalRequest: "Create user",
      approvalInbox: "External requests",
      approvedUsers: "Active users",
      firstName: "First name",
      lastName: "Last name",
      email: "Email",
      phone: "Phone",
      role: "Role",
      temporaryPassword: "Temporary password",
      notes: "Notes",
      saveRequest: "Save request",
      createUser: "Create user",
      approve: "Approve",
      reject: "Reject",
      noRequests: "There are no requests.",
      noVisibleUsers: "There are no users visible for this role.",
      assignedDevices: "Assigned devices",
      noAssignedDevices: "No devices",
      settings: "Settings",
      settingsSub: "Profile, devices, recipes, AWS MQTT and library",
      quickDevices: "Dispensers",
      quickDevicesSub: "Quick selection of the active device",
      myProfile: "My profile",
      sbtPrivateLogs: "Private SBT log",
      sbtPrivateLogsSub: "Visible only to the super user. Tracks sign-ins and sent messages from sbt@haspglobal.com.",
      noSbtLogs: "There is no SBT activity yet.",
      auditLogin: "Sign in",
      auditMqttPublish: "Manual MQTT message",
      auditRecipePublish: "Recipe publish",
      auditAlcoholPurityPublish: "Alcohol concentration publish",
      auditDetails: "Details",
      mqttSummary: "MQTT summary",
      deviceManagement: "Device management",
      newDevice: "New device",
      code: "ID / Code",
      visibleName: "Visible name",
      city: "City",
      location: "Location",
      sendTopic: "Send topic",
      receiveTopic: "Receive topic",
      recipePublishTopic: "Recipe topic",
      alcoholPurityTopic: "Alcohol concentration topic",
      owner: "Primary owner",
      editDevice: "Device to edit",
      selectDevice: "Select a device",
      incomingMap: "Incoming message mapping",
      saveDevice: "Save device",
      saveOk: "Saved successfully.",
      noDeviceSelected: "Select a device to view its detail.",
      assignmentAndRecipe: "Assignment and per-tap recipe",
      assignmentAndRecipeSub: "Physical tap selector and percentage recipe editor",
      assignUserToDevice: "Assign user to device",
      assignDevice: "Assign device",
      assignedUsers: "Users already assigned",
      noAssignedUsers: "There are no assigned users yet.",
      physicalSelector: "Physical tap selector",
      tap: "Tap",
      mbb: "MBB %",
      dhops: "D-hops %",
      alcohol: "Alcohol %",
      purity: "Alcohol concentration %",
      saveRecipe: "Save recipe",
      recipeSaved: "Recipe saved.",
      recipeTopicMissing: "The recipe was saved, but this device has no recipe topic configured.",
      recipeSentTo: "Recipe sent to",
      alcoholPurityGlobal: "Global alcohol concentration",
      alcoholPurityGlobalSub: "This value applies to the whole dispenser and is sent separately from each tap recipe.",
      alcoholConcentration: "Alcohol concentration",
      bagVolumeMl: "Bag volume (ml)",
      bagVolumeFixed: "Fixed additive volume",
      saveAlcoholPurity: "Save alcohol concentration",
      alcoholPuritySaved: "Alcohol concentration saved.",
      alcoholic: "Alcoholic",
      nonAlcoholic: "Non-alcoholic",
      mqttAndMessages: "AWS MQTT and messages",
      mqttAndMessagesSub: "Main connection, manual send and history",
      connectionName: "Connection name",
      endpoint: "Endpoint",
      clientId: "Client ID",
      region: "Region",
      username: "Username",
      password: "Password / token",
      publishBase: "Base publish topic",
      subscribeBase: "Base subscribe topic",
      saveMqtt: "Save MQTT",
      connect: "Connect",
      targetTopic: "Target topic",
      payload: "JSON payload",
      sendMessage: "Send message",
      connected: "Connected",
      disconnected: "Disconnected",
      library: "Message library",
      librarySub: "Super user can create, edit and delete. Others can only copy.",
      libraryLabel: "Message",
      libraryMeaning: "What it does or means",
      libraryPayload: "Payload",
      createTemplate: "Save to library",
      updateTemplate: "Update message",
      copy: "Copy",
      edit: "Edit",
      remove: "Delete",
      visualEditor: "Graphic editor",
      visualEditorSub: "Configure the physical selector images by device",
      topImage: "Top image",
      tapImage: "Tap image",
      uploadImage: "Upload image",
      clearImage: "Clear image",
      saveImage: "Save image",
      saveVisuals: "Save images",
      visualsSaved: "Images saved.",
      noLibrary: "There are no library messages yet.",
      ticketsTitle: "Tickets",
      ticketsSub: "Everyone can create tickets. The super user sees and updates them all.",
      newTicket: "New ticket",
      ticketList: "Ticket list",
      assignedTo: "Assigned to",
      markCompleted: "Mark completed",
      assignedBy: "Assigned by",
      completedBy: "Completed by",
      pendingReviewNotice: "Notification pending for super user",
      category: "Category",
      priority: "Priority",
      relatedDevice: "Related device",
      description: "Description",
      createTicket: "Create ticket",
      review: "In review",
      resolve: "Resolve",
      close: "Close",
      noTicketRecords: "There are no tickets.",
      equipment: "Equipment",
      consumption: "Consumption",
      profitability: "Profitability",
      experience: "User Experience",
      support: "Support",
      panelEquipment: "Equipment operation",
      panelEquipmentSub: "State, topics, telemetry and active recipe",
      panelConsumption: "Consumption and product",
      panelConsumptionSub: "Levels and servings only from real telemetry",
      panelProfit: "Profitability",
      panelProfitSub: "Values stay at zero until real revenue arrives",
      panelUx: "User experience",
      panelUxSub: "Real user, ticket and request activity",
      noData: "No data",
      noDevice: "No device",
      noPhone: "Not provided",
      status: "Status",
      online: "online",
      warning: "warning",
      offline: "offline",
      sent: "sent",
      receivedDir: "received",
      guest: "Guest",
      bartender: "Bartender",
      admin: "Administrator",
      superUser: "Super user",
      copyDone: "Message copied to clipboard.",
      actions: "Actions",
      dhopsNonAlcoholic: "D-hops non-alcoholic",
      dhopsNonAlcoholicSub: "This value applies only to the non-alcoholic recipe. MBB uses the same value configured above.",
      sharedRecipeIntro: "Shared MBB for both recipes. Adjust the alcoholic recipe here and the non-alcoholic D-hops below.",
      servedMlTitle: "ML served",
      servedMlSub: "Water, sparkling water and taps from telemetry",
      concentrateRemainingTitle: "Concentrate remaining",
      concentrateRemainingSub: "Per-dispenser bags from telemetry",
      water: "Water",
      sparklingWater: "Sparkling water",
      liveTelemetry: "Live telemetry",
      noTelemetryYet: "No telemetry yet",
      show: "Show",
      hide: "Hide",
    },
  };

  const DEFAULT_DEVICE_UI = {
    top_image: "/device-ui/defaults/top-general.png",
    tap_images: {
      1: "/device-ui/defaults/tap-1.png",
      2: "/device-ui/defaults/tap-2.png",
      3: "/device-ui/defaults/tap-3.png",
      4: "/device-ui/defaults/tap-4.png",
    },
  };

  function t(key) {
    const lang = window.LANG === "es" ? "es" : "en";
    return TEXT[lang][key] || TEXT.en[key] || key;
  }

  function qs(selector) {
    return document.querySelector(selector);
  }

  function qsa(selector) {
    return Array.from(document.querySelectorAll(selector));
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initials(name) {
    return String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }

  function roleLabel(role) {
    return {
      super_user: t("superUser"),
      admin: t("admin"),
      bartender: t("bartender"),
      guest: t("guest"),
    }[role] || role;
  }

  function statusLabel(status) {
    return {
      online: t("online"),
      warning: t("warning"),
      offline: t("offline"),
      sent: t("sent"),
      received: t("receivedDir"),
    }[status] || status;
  }

  function setSession(token) {
    state.token = token || "";
    if (token) localStorage.setItem("haspToken", token);
    else localStorage.removeItem("haspToken");
  }

  function canManageUsers() {
    return ["super_user", "admin"].includes(state.user?.role);
  }

  function isSuperUser() {
    return state.user?.role === "super_user";
  }

  function isAdmin() {
    return state.user?.role === "admin";
  }

  function isBartenderOrGuest() {
    return ["bartender", "guest"].includes(state.user?.role);
  }

  function canManageDevices() {
    return isSuperUser();
  }

  function canManageMqtt() {
    return isSuperUser();
  }

  function canViewConsumption() {
    return isSuperUser();
  }

  function canEditRecipes() {
    return ["super_user", "admin"].includes(state.user?.role);
  }

  function canViewRecipesOnly() {
    return isBartenderOrGuest();
  }

  function selectedDevice() {
    return state.devices.find((device) => String(device.id) === String(state.selectedDeviceId)) || null;
  }

  function ensureDrafts() {
    const device = selectedDevice();
    if (!device) {
      state.tapDrafts = {};
      state.visualDraft = null;
      return;
    }
    state.tapDrafts = {};
    for (const tap of device.tap_recipes || []) {
      state.tapDrafts[tap.tap_number] = {
        tap_number: tap.tap_number,
        mbb_percent: clampRecipeField(tap.mbb_percent || 0, "mbb"),
        d_hops_percent: clampRecipeField(tap.d_hops_percent || 0, "dhops"),
        alcohol_percent: clampRecipeField(tap.alcohol_percent || 0, "alcohol"),
        alcohol_purity_percent: clampRecipeField(tap.alcohol_purity_percent || 0, "purity"),
        na_d_hops_percent: clampRecipeField(tap.na_d_hops_percent || 0, "na_dhops"),
      };
    }
    if (!state.tapDrafts[state.activeTapNumber]) state.activeTapNumber = 1;
    state.visualDraft = parseUiConfig(device.ui_config);
  }

  function parseUiConfig(value) {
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

  function getDisplayUiConfig(value) {
    const parsed = parseUiConfig(value);
    return {
      top_image: parsed.top_image || DEFAULT_DEVICE_UI.top_image,
      tap_images: {
        1: parsed.tap_images?.[1] || DEFAULT_DEVICE_UI.tap_images[1],
        2: parsed.tap_images?.[2] || DEFAULT_DEVICE_UI.tap_images[2],
        3: parsed.tap_images?.[3] || DEFAULT_DEVICE_UI.tap_images[3],
        4: parsed.tap_images?.[4] || DEFAULT_DEVICE_UI.tap_images[4],
      },
    };
  }

  function clampRecipeValue(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return 0;
    return Math.min(99, Math.max(0, Math.round(numeric)));
  }

  function clampRecipeField(value, kind) {
    const limits = {
      mbb: 25,
      dhops: 10,
      alcohol: 10,
      purity: 99,
      na_mbb: 25,
      na_dhops: 10,
    };
    const numeric = Number(value);
    const max = limits[kind] ?? 99;
    if (!Number.isFinite(numeric)) return 0;
    return Math.min(max, Math.max(0, Math.round(numeric)));
  }

  function serializeUiConfig(uiConfig) {
    return JSON.stringify(parseUiConfig(uiConfig));
  }

  function syncSelectedDeviceUiConfig() {
    const device = selectedDevice();
    if (!device || !state.visualDraft) return;
    const serialized = serializeUiConfig(state.visualDraft);
    device.ui_config = serialized;
    if (Array.isArray(state.dashboard?.devices)) {
      const dashboardDevice = state.dashboard.devices.find((item) => String(item.id) === String(device.id));
      if (dashboardDevice) dashboardDevice.ui_config = serialized;
    }
  }

  function persistSettingsPanels() {
    localStorage.setItem("haspSettingsPanels", JSON.stringify(state.settingsPanels));
  }

  function setSettingsSectionVisibility(section, visible) {
    const node = document.querySelector(`[data-settings-section="${section}"]`);
    if (node) node.style.display = visible ? "" : "none";
  }

  function renderSettingsAccess() {
    setSettingsSectionVisibility("device", canManageDevices());
    setSettingsSectionVisibility("mqtt", canManageMqtt());
    setSettingsSectionVisibility("visual", isSuperUser());
    setSettingsSectionVisibility("library", isSuperUser());
    setSettingsSectionVisibility("recipe", !!state.user);

    const mqttSummaryCard = document.getElementById("mqtt-status-box")?.closest(".card");
    if (mqttSummaryCard) mqttSummaryCard.style.display = canManageMqtt() || isAdmin() ? "" : "none";
  }

  function settingsAccordion(section, tone, title, sub, body, actions = "") {
    const open = state.settingsPanels[section] !== false;
    return `
      <section class="settings-accordion ${open ? "" : "collapsed"}" data-tone="${tone}" data-settings-section="${section}">
        <div class="settings-accordion-header" data-toggle-settings-section="${section}">
          <div>
            <div class="settings-accordion-title">${title}</div>
            <div class="settings-accordion-sub">${sub}</div>
          </div>
          <div class="settings-accordion-actions">
            ${actions}
            <button class="settings-toggle" type="button" data-toggle-settings-section="${section}">
              <span class="settings-toggle-label">${open ? t("hide") : t("show")}</span>
              <span class="settings-toggle-caret">▾</span>
            </button>
          </div>
        </div>
        <div class="settings-accordion-body">${body}</div>
      </section>
    `;
  }

  async function api(path, options = {}) {
    const response = await fetch(path, {
      headers: {
        "Content-Type": "application/json",
        ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Error");
    return data;
  }

  function showFeedback(id, message, ok) {
    const node = document.getElementById(id);
    if (!node) return;
    node.style.display = "block";
    node.style.background = ok ? "var(--gr-p)" : "var(--rd-p)";
    node.style.color = ok ? "#1a8050" : "#b03030";
    node.textContent = message;
  }

  function injectStyles() {
    if (document.getElementById("hasp-runtime-style")) return;
    const style = document.createElement("style");
    style.id = "hasp-runtime-style";
    style.textContent = `
      .sidebar{width:260px}
      .content{margin-left:260px}
      .app-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
      .stack{display:flex;flex-direction:column;gap:12px}
      .empty-box{padding:14px;border:1px dashed var(--bd);border-radius:12px;background:var(--lt);font-size:12px;color:var(--md)}
      .list-card{padding:12px 14px;border-radius:12px;background:var(--lt);border:1px solid rgba(0,0,0,.05);margin-bottom:10px}
      .list-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
      .list-title{font-size:13px;font-weight:700}
      .list-sub{font-size:11px;color:var(--md);margin-top:4px;line-height:1.5}
      .badge-soft{display:inline-flex;padding:4px 8px;border-radius:999px;font-size:10px;font-weight:700}
      .badge-ok{background:var(--gr-p);color:#1a8050}
      .badge-pending{background:var(--am-p);color:#9a6010}
      .badge-off{background:var(--rd-p);color:#b03030}
      .badge-info{background:var(--te-p);color:var(--te)}
      .inline-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
      .mini-btn{padding:8px 12px;border-radius:8px;border:none;font:inherit;font-size:12px;font-weight:600;cursor:pointer}
      .mini-btn.primary{background:var(--or);color:#fff}
      .mini-btn.secondary{background:#fff;border:1px solid var(--bd);color:var(--md)}
      .mini-btn.danger{background:var(--rd-p);color:#b03030}
      .mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
      .kv{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--bd);font-size:12px}
      .kv:last-child{border-bottom:none}
      .kv .k{color:var(--md)}
      .kv .v{text-align:right;font-weight:600}
      .library-table{width:100%;border-collapse:collapse;font-size:12px}
      .library-table th,.library-table td{padding:10px 8px;border-bottom:1px solid var(--bd);vertical-align:top;text-align:left}
      .library-table th{font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--md)}
      .tap-layout{display:flex;flex-direction:column;gap:18px;margin-top:16px}
      .tap-hero{background:linear-gradient(180deg,#fff,#f5f6f9);border:1px solid var(--bd);border-radius:20px;padding:18px}
      .tap-figure{display:flex;flex-direction:column;gap:18px}
      .tap-head{height:160px;border-radius:18px;background:#20252c;position:relative;width:100%}
      .tap-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
      .tap-button{display:flex;flex-direction:column;align-items:center;gap:10px;padding:14px;border:1px solid var(--bd);border-radius:16px;background:#fff;cursor:pointer;min-height:220px;justify-content:center}
      .tap-button.active{border-color:var(--or);background:var(--or-p)}
      .tap-nozzle{width:18px;height:54px;border-radius:10px;background:#cfd6e2;position:relative}
      .tap-nozzle::after{content:'';position:absolute;bottom:-4px;left:-8px;width:34px;height:10px;background:#9aa6b8;border-radius:8px}
      .tap-image{width:100%;height:156px;object-fit:cover;border-radius:12px;background:#fff}
      .head-image{width:100%;height:160px;object-fit:cover;border-radius:18px;display:block}
      .visual-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
      .tap-tag{font-size:11px;font-weight:700}
      .slider-wrap{display:grid;grid-template-columns:1fr 90px;gap:10px;align-items:center}
      .slider-wrap input[type=range]{width:100%}
      #settings-device-header{min-height:86px;margin-bottom:14px}
      #settings-device-header .device-sticky-bar{position:fixed;top:16px;left:288px;right:28px;z-index:120;display:flex;justify-content:space-between;gap:12px;align-items:center;padding:12px 14px;margin:0;background:rgba(255,255,255,.98);backdrop-filter:blur(8px);border:1px solid var(--bd);border-radius:16px;box-shadow:0 8px 24px rgba(15,23,42,.08)}
      .device-sticky-name{font-size:18px;font-weight:800}
      .device-sticky-sub{font-size:12px;color:var(--md);margin-top:2px}
      .device-sticky-chip{display:inline-flex;align-items:center;padding:8px 12px;border-radius:999px;background:var(--or-p);color:var(--or);font-size:12px;font-weight:800;white-space:nowrap}
      .settings-accordion{border:1px solid var(--bd);border-radius:18px;background:#fff;margin-bottom:16px;overflow:hidden;box-shadow:0 8px 28px rgba(15,23,42,.04)}
      .settings-accordion[data-tone="device"]{border-top:5px solid #e8622a;background:linear-gradient(180deg,#fff,#fff8f4)}
      .settings-accordion[data-tone="mqtt"]{border-top:5px solid #1a7d6f;background:linear-gradient(180deg,#fff,#f4fbf9)}
      .settings-accordion[data-tone="recipe"]{border-top:5px solid #f0a429;background:linear-gradient(180deg,#fff,#fffaf1)}
      .settings-accordion[data-tone="visual"]{border-top:5px solid #d94f70;background:linear-gradient(180deg,#fff,#fff6f8)}
      .settings-accordion[data-tone="library"]{border-top:5px solid #5b6ee1;background:linear-gradient(180deg,#fff,#f6f7ff)}
      .settings-accordion-header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 20px;cursor:pointer}
      .settings-accordion-title{font-family:'Space Grotesk',sans-serif;font-size:20px;font-weight:700}
      .settings-accordion-sub{font-size:12px;color:var(--md);margin-top:4px}
      .settings-accordion-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
      .settings-toggle{display:inline-flex;align-items:center;gap:8px;padding:10px 14px;border:none;border-radius:999px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;background:#fff;color:var(--dk);box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
      .settings-toggle-caret{font-size:14px;transition:transform .2s ease}
      .settings-accordion.collapsed .settings-toggle-caret{transform:rotate(-90deg)}
      .settings-accordion-body{padding:0 20px 20px}
      .settings-accordion.collapsed .settings-accordion-body{display:none}
      .recipe-panel{background:#fff;border:1px solid var(--bd);border-radius:20px;padding:18px}
      .recipe-title{font-size:22px;font-weight:800;margin:0 0 12px}
      .recipe-highlight{margin-top:18px;padding:18px;border-radius:18px;border:2px solid rgba(240,164,41,.35);background:linear-gradient(180deg,#fffaf1 0%,#fff 100%)}
      .recipe-highlight-title{font-size:16px;font-weight:800;margin-bottom:6px}
      .recipe-highlight-sub{font-size:12px;color:var(--md);margin-bottom:10px}
      .consumption-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
      .consumption-panel{background:#fff;border:1px solid var(--bd);border-radius:16px;padding:18px}
      .consumption-panel.served{border-top:5px solid #1a7d6f;background:linear-gradient(180deg,#fff,#f4fbf9)}
      .consumption-panel.stock{border-top:5px solid #e8622a;background:linear-gradient(180deg,#fff,#fff8f4)}
      .consumption-metric-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .consumption-metric{padding:14px;border-radius:14px;background:#fff;border:1px solid rgba(0,0,0,.06)}
      .consumption-metric-label{font-size:11px;font-weight:700;color:var(--md);text-transform:uppercase;letter-spacing:.4px}
      .consumption-metric-value{font-family:'Space Grotesk',sans-serif;font-size:24px;font-weight:700;margin-top:6px}
      .consumption-metric-note{font-size:11px;color:var(--md);margin-top:4px}
      .sidebar-section{white-space:nowrap}
      .nav-item{white-space:nowrap}
      .user-row{align-items:flex-start}
      .user-row>div:nth-child(2){min-width:0}
      .user-role{word-break:break-word}
      @media(max-width:1180px){.app-grid{grid-template-columns:1fr}.tap-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:820px){
        .main-layout{display:block}
        .sidebar{position:relative;width:100%;height:auto}
        .content{margin-left:0;padding:18px}
        #settings-device-header .device-sticky-bar{left:18px;right:18px;top:12px}
      }
      @media(max-width:640px){
        .kpi-row{grid-template-columns:1fr 1fr}
        .tf-row{grid-template-columns:1fr!important}
        .tap-grid{grid-template-columns:1fr 1fr}
        .tap-head,.head-image{height:120px}
        .consumption-grid,.consumption-metric-grid{grid-template-columns:1fr}
      }
    `;
    document.head.appendChild(style);
  }

  function loginCopy() {
    const title = qs(".login-card h2");
    const sub = qs(".login-card p");
    const button = qs(".login-card .btn-login");
    const hint = qs(".login-hint");
    if (title) title.textContent = t("loginTitle");
    if (sub) sub.textContent = t("loginSub");
    if (button) button.innerHTML = `${t("signIn")} &rarr;`;
    if (hint) hint.remove();
  }

  function removePublicRequestUi() {
    const block = document.getElementById("public-register-box");
    if (block) block.remove();
  }

  function navByTarget(target) {
    return qsa(".nav-item").find((item) => (item.getAttribute("onclick") || "").includes(`nav('${target}'`));
  }

  function normalizeNavigation() {
    const targets = ["home", "m1", "m2", "m3", "m4", "m5", "admin", "settings"];
    for (const target of targets) {
      const item = navByTarget(target);
      if (item) {
        item.style.display = "flex";
        item.onclick = function () {
          showPage(target, item);
        };
      }
    }
    const hidden = navByTarget("ticket");
    if (hidden) hidden.style.display = "none";
  }

  function showPage(id, navItem) {
    qsa(".page").forEach((page) => page.classList.remove("active"));
    qsa(".nav-item").forEach((item) => item.classList.remove("active"));
    const page = document.getElementById(`page-${id}`);
    if (page) page.classList.add("active");
    if (navItem) navItem.classList.add("active");
  }

  function renderShell() {
    injectStyles();
    loginCopy();
    removePublicRequestUi();
    normalizeNavigation();

    const pageMap = {
      home: document.getElementById("page-home"),
      m1: document.getElementById("page-m1"),
      m2: document.getElementById("page-m2"),
      m3: document.getElementById("page-m3"),
      m4: document.getElementById("page-m4"),
      m5: document.getElementById("page-m5"),
      admin: document.getElementById("page-admin"),
      settings: document.getElementById("page-settings"),
    };

    pageMap.home.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title" id="home-title"></div>
          <div class="page-sub" id="home-sub"></div>
        </div>
        <div class="chip"><span class="chip-dot"></span><span id="home-live"></span></div>
      </div>
      <div class="kpi-row">
        <div class="kpi c-te"><div class="kpi-lbl">${t("devices")}</div><div class="kpi-val" id="kpi-devices">0</div><div class="kpi-note">${t("registered")}</div></div>
        <div class="kpi c-or"><div class="kpi-lbl">${t("users")}</div><div class="kpi-val" id="kpi-users">0</div><div class="kpi-note">${t("visibleRole")}</div></div>
        <div class="kpi c-am"><div class="kpi-lbl">${t("requests")}</div><div class="kpi-val" id="kpi-approvals">0</div><div class="kpi-note">${t("pending")}</div></div>
        <div class="kpi c-gr"><div class="kpi-lbl">${t("mqttMessages")}</div><div class="kpi-val" id="kpi-messages">0</div><div class="kpi-note">${t("received")}</div></div>
        <div class="kpi c-rd"><div class="kpi-lbl">${t("tickets")}</div><div class="kpi-val" id="kpi-tickets">0</div><div class="kpi-note">${t("open")}</div></div>
      </div>
      <div class="app-grid">
        <div class="card"><div class="card-title">${t("realStatus")}</div><div class="card-sub">${t("devices")} · MQTT</div><div id="home-devices"></div></div>
        <div class="card"><div class="card-title">${t("latestMqtt")}</div><div class="card-sub">${t("received")} / TX</div><div id="home-messages"></div></div>
      </div>
      <div class="app-grid">
        <div class="card"><div class="card-title">${t("latestApprovals")}</div><div class="card-sub">${t("usersApprovalsSub")}</div><div id="home-approvals"></div></div>
        <div class="card"><div class="card-title">${t("latestTickets")}</div><div class="card-sub">${t("ticketsSub")}</div><div id="home-tickets"></div></div>
      </div>
    `;

    pageMap.m1.innerHTML = `
      <div class="page-header"><div><div class="page-title">${t("panelEquipment")}</div><div class="page-sub">${t("panelEquipmentSub")}</div></div></div>
      <div class="app-grid">
        <div class="card"><div class="card-title">${t("devices")}</div><div id="m1-devices"></div></div>
        <div class="card"><div class="card-title">${t("physicalSelector")}</div><div id="m1-recipe"></div></div>
      </div>
    `;

    pageMap.m2.innerHTML = `
      <div class="page-header">
        <div><div class="page-title">${t("panelConsumption")}</div><div class="page-sub">${t("panelConsumptionSub")}</div></div>
        <div class="tf" style="min-width:280px;margin:0"><label>${t("devices")}</label><select id="m2-device-select"></select></div>
      </div>
      <div id="m2-consumption-panels"></div>
      <div class="card"><div class="card-title">${t("latestMqtt")}</div><div class="card-sub">${t("received")} · ${t("devices")}</div><div id="m2-messages"></div></div>
    `;

    pageMap.m3.innerHTML = `
      <div class="page-header"><div><div class="page-title">${t("panelProfit")}</div><div class="page-sub">${t("panelProfitSub")}</div></div></div>
      <div class="app-grid">
        <div class="card"><div class="card-title">${t("devices")}</div><div id="m3-finance"></div></div>
        <div class="card"><div class="card-title">${t("notes")}</div><div class="empty-box">${t("noData")}</div></div>
      </div>
    `;

    pageMap.m4.innerHTML = `
      <div class="page-header"><div><div class="page-title">${t("panelUx")}</div><div class="page-sub">${t("panelUxSub")}</div></div></div>
      <div class="app-grid">
        <div class="card"><div class="card-title">${t("users")}</div><div id="m4-users"></div></div>
        <div class="card"><div class="card-title">${t("tickets")}</div><div id="m4-tickets"></div></div>
      </div>
    `;

    pageMap.admin.innerHTML = `
      <div class="page-header"><div><div class="page-title">${t("usersApprovals")}</div><div class="page-sub">${t("usersApprovalsSub")}</div></div></div>
      <div class="app-grid">
        <div class="card">
          <div class="card-title">${t("createInternalRequest")}</div>
          <div class="tf-row">
            <div class="tf"><label>${t("firstName")}</label><input id="req-first-name" type="text"/></div>
            <div class="tf"><label>${t("lastName")}</label><input id="req-last-name" type="text"/></div>
          </div>
          <div class="tf-row">
            <div class="tf"><label>${t("email")}</label><input id="req-email" type="email"/></div>
            <div class="tf"><label>${t("phone")}</label><input id="req-phone" type="text"/></div>
          </div>
        <div class="tf-row">
          <div class="tf"><label>${t("role")}</label><select id="req-role"></select></div>
          <div class="tf"><label>${t("temporaryPassword")}</label><input id="req-password" type="password"/></div>
        </div>
          <div class="btn-row"><button class="btn btn-p" id="send-approval-btn" type="button">${t("createUser")}</button></div>
          <div id="approval-feedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600"></div>
        </div>
        <div class="card"><div class="card-title">${t("approvalInbox")}</div><div id="approval-list"></div></div>
      </div>
      <div class="card"><div class="card-title">${t("approvedUsers")}</div><div id="user-directory-list"></div></div>
    `;

    pageMap.settings.innerHTML = `
      <div class="page-header"><div><div class="page-title">${t("settings")}</div><div class="page-sub">${t("settingsSub")}</div></div></div>
      <div id="settings-device-header"></div>
      <div class="card" style="margin-bottom:16px">
        <div class="card-title">${t("quickDevices")}</div>
        <div class="list-sub" style="margin-bottom:14px">${t("quickDevicesSub")}</div>
        <div id="settings-device-tabs"></div>
      </div>
      <div class="app-grid">
        <div class="card"><div class="card-title">${t("myProfile")}</div><div id="profile-summary"></div></div>
        <div class="card"><div class="card-title">${t("mqttSummary")}</div><div id="mqtt-status-box"></div></div>
      </div>
      ${settingsAccordion("device", "device", t("deviceManagement"), t("settingsSub"), `
        <div class="app-grid">
          <div class="card" style="margin:0;border-color:#ffd7c2;background:linear-gradient(180deg,#fff8f3 0%,#ffffff 100%)">
            <div class="list-head" style="margin-bottom:14px">
              <div>
                <div class="card-title">${t("newDevice")}</div>
                <div class="list-sub">${t("saveDevice")}</div>
              </div>
              <button class="mini-btn secondary" id="reset-device-btn" type="button">${t("newDevice")}</button>
            </div>
            <div class="tf-row">
              <div class="tf"><label>${t("code")}</label><input id="device-code" type="text"/></div>
              <div class="tf"><label>${t("visibleName")}</label><input id="device-name" type="text"/></div>
            </div>
            <div class="tf-row">
              <div class="tf"><label>${t("city")}</label><input id="device-city" type="text"/></div>
              <div class="tf"><label>${t("location")}</label><input id="device-location" type="text"/></div>
            </div>
            <div class="tf-row">
              <div class="tf"><label>${t("sendTopic")}</label><input id="device-send-topic" class="mono" type="text"/></div>
              <div class="tf"><label>${t("receiveTopic")}</label><input id="device-receive-topic" class="mono" type="text"/></div>
            </div>
            <div class="tf"><label>${t("recipePublishTopic")}</label><input id="device-recipe-topic" class="mono" type="text"/></div>
            <div class="tf"><label>${t("alcoholPurityTopic")}</label><input id="device-purity-topic" class="mono" type="text"/></div>
            <div class="tf"><label>${t("owner")}</label><select id="device-owner"></select></div>
            <div class="tf"><label>${t("incomingMap")}</label><textarea id="device-message-config" class="mono"></textarea></div>
            <div class="btn-row"><button class="btn btn-p" id="save-device-btn" type="button">${t("saveDevice")}</button></div>
            <div id="device-feedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600"></div>
          </div>
          <div class="card" style="margin:0;border-color:#cfe7ff;background:linear-gradient(180deg,#f6fbff 0%,#ffffff 100%)">
            <div class="card-title">${t("devices")}</div>
            <div class="list-sub" style="margin-bottom:14px">${t("editDevice")}</div>
            <div class="tf"><label>${t("editDevice")}</label><select id="settings-disp"></select></div>
            <div id="device-directory"></div>
          </div>
        </div>
      `)}
      ${settingsAccordion("mqtt", "mqtt", t("mqttAndMessages"), t("mqttAndMessagesSub"), `
        <div class="tf"><label>${t("connectionName")}</label><input id="mqtt-name" type="text"/></div>
        <div class="tf"><label>${t("endpoint")}</label><input id="mqtt-endpoint" class="mono" type="text"/></div>
        <div class="tf-row">
          <div class="tf"><label>${t("clientId")}</label><input id="mqtt-client-id" class="mono" type="text"/></div>
          <div class="tf"><label>${t("region")}</label><input id="mqtt-region" type="text"/></div>
        </div>
        <div class="tf-row">
          <div class="tf"><label>${t("username")}</label><input id="mqtt-username" type="text"/></div>
          <div class="tf"><label>${t("password")}</label><input id="mqtt-password" type="password"/></div>
        </div>
        <div class="tf-row">
          <div class="tf"><label>${t("publishBase")}</label><input id="mqtt-publish-topic" class="mono" type="text"/></div>
          <div class="tf"><label>${t("subscribeBase")}</label><input id="mqtt-subscribe-topic" class="mono" type="text"/></div>
        </div>
        <div class="btn-row"><button class="btn btn-p" id="save-mqtt-btn" type="button">${t("saveMqtt")}</button><button class="btn btn-s" id="connect-mqtt-btn" type="button">${t("connect")}</button></div>
        <div class="hr"></div>
        <div class="tf"><label>${t("targetTopic")}</label><input id="mqtt-send-topic" class="mono" type="text"/></div>
        <div class="tf"><label>${t("payload")}</label><textarea id="mqtt-send-payload" class="mono">{"command":"ping"}</textarea></div>
        <div class="btn-row"><button class="btn btn-p" id="send-mqtt-btn" type="button">${t("sendMessage")}</button></div>
        <div id="mqtt-messages-box"></div>
      `)}
      ${settingsAccordion("recipe", "recipe", t("assignmentAndRecipe"), t("assignmentAndRecipeSub"), `<div id="device-detail-panel"></div>`)}
      ${settingsAccordion("visual", "visual", t("visualEditor"), t("visualEditorSub"), `<div id="visual-editor-panel"></div>`)}
      ${settingsAccordion("library", "library", t("library"), t("librarySub"), `<div id="template-editor"></div><div id="template-table"></div>`)}
    `;

    pageMap.m5.innerHTML = `
      <div class="page-header"><div><div class="page-title">${t("ticketsTitle")}</div><div class="page-sub">${t("ticketsSub")}</div></div></div>
      <div class="app-grid">
        <div class="card">
          <div class="card-title">${t("newTicket")}</div>
          <div class="tf"><label>${t("title")}</label><input id="ticket-title" type="text"/></div>
          <div class="tf-row">
            <div class="tf"><label>${t("category")}</label><input id="ticket-category" type="text"/></div>
            <div class="tf"><label>${t("priority")}</label><select id="ticket-priority"><option value="low">low</option><option value="medium">medium</option><option value="high">high</option><option value="critical">critical</option></select></div>
          </div>
          <div class="tf"><label>${t("relatedDevice")}</label><select id="ticket-device"></select></div>
          <div id="ticket-assignee-wrap"></div>
          <div class="tf"><label>${t("description")}</label><textarea id="ticket-description"></textarea></div>
          <div class="btn-row"><button class="btn btn-p" id="save-ticket-btn" type="button">${t("createTicket")}</button></div>
          <div id="ticket-feedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600"></div>
        </div>
        <div class="card"><div class="card-title">${t("ticketList")}</div><div id="ticket-list"></div></div>
      </div>
    `;
  }

  function renderProfile() {
    const node = document.getElementById("profile-summary");
    if (!node || !state.user) return;
    const auditBlock = isSuperUser()
      ? `
        <div class="hr" style="margin:16px 0"></div>
        <div class="card-title" style="font-size:18px">${t("sbtPrivateLogs")}</div>
        <div class="list-sub" style="margin-bottom:12px">${t("sbtPrivateLogsSub")}</div>
        <div>
          ${(state.sbtAuditLogs || []).length
            ? state.sbtAuditLogs.map((log) => `
              <div class="list-card" style="margin-bottom:10px">
                <div class="list-head">
                  <div class="list-title">${escapeHtml(auditActionLabel(log.action_type))}</div>
                  <div class="list-sub">${escapeHtml(formatAuditDate(log.created_at))}</div>
                </div>
                ${log.topic ? `<div class="kv"><span class="k">Topic</span><span class="v mono">${escapeHtml(log.topic)}</span></div>` : ""}
                ${log.details ? `<div class="kv"><span class="k">${t("auditDetails")}</span><span class="v">${escapeHtml(log.details)}</span></div>` : ""}
                ${log.payload ? `<div class="list-sub mono" style="margin-top:10px;white-space:pre-wrap">${escapeHtml(formatAuditPayload(log.payload))}</div>` : ""}
              </div>
            `).join("")
            : `<div class="empty-box">${t("noSbtLogs")}</div>`}
        </div>
      `
      : "";
    node.innerHTML = `
      <div class="kv"><span class="k">${t("firstName")}</span><span class="v">${escapeHtml(state.user.full_name)}</span></div>
      <div class="kv"><span class="k">${t("email")}</span><span class="v">${escapeHtml(state.user.email)}</span></div>
      <div class="kv"><span class="k">${t("phone")}</span><span class="v">${escapeHtml(state.user.phone || t("noPhone"))}</span></div>
      <div class="kv"><span class="k">${t("role")}</span><span class="v">${escapeHtml(roleLabel(state.user.role))}</span></div>
      ${auditBlock}
    `;
  }

  function renderHome() {
    const title = document.getElementById("home-title");
    const sub = document.getElementById("home-sub");
    const live = document.getElementById("home-live");
    if (title) title.textContent = `${t("hello")}, ${state.user?.first_name || "user"}`;
    if (sub) sub.textContent = `${new Date().toLocaleString(window.LANG === "es" ? "es-CO" : "en-US")} · ${t("live")}`;
    if (live) live.textContent = `${state.dashboard?.kpis?.activeDevices || 0} ${t("devices").toLowerCase()} ${window.LANG === "es" ? "activos" : "active"}`;

    const received = state.mqttMessages.filter((msg) => msg.direction === "received");
    const openTickets = state.tickets.filter((ticket) => !["closed", "resolved"].includes(ticket.status));
    text("kpi-devices", state.devices.length);
    text("kpi-users", state.users.length);
    text("kpi-approvals", state.approvals.filter((item) => item.status === "pending").length);
    text("kpi-messages", received.length);
    text("kpi-tickets", openTickets.length);

    renderList("home-devices", state.devices, t("noDevices"), (device) => `
      <div class="list-card">
        <div class="list-head">
          <div><div class="list-title">${escapeHtml(device.name)}</div><div class="list-sub">${escapeHtml(device.code)} · ${escapeHtml(device.location_name || t("noData"))}</div></div>
          <span class="badge-soft ${badgeClass(device.status)}">${escapeHtml(statusLabel(device.status || "offline"))}</span>
        </div>
        <div class="kv"><span class="k">RX</span><span class="v mono">${escapeHtml(device.receive_topic || "-")}</span></div>
        <div class="kv"><span class="k">TX</span><span class="v mono">${escapeHtml(device.send_topic || "-")}</span></div>
      </div>
    `);

    renderList("home-messages", received.slice(0, 6), t("noMessages"), (msg) => `
      <div class="list-card">
        <div class="list-title mono">${escapeHtml(msg.topic)}</div>
        <div class="list-sub">${escapeHtml(msg.device_name || t("noDevice"))} · ${escapeHtml(msg.created_at || "")}</div>
        <div class="list-sub mono">${escapeHtml(String(msg.payload).slice(0, 180))}</div>
      </div>
    `);

    renderList("home-approvals", state.approvals.slice(0, 6), t("noApprovals"), (req) => `
      <div class="list-card">
        <div class="list-title">${escapeHtml(req.first_name)} ${escapeHtml(req.last_name)}</div>
        <div class="list-sub">${escapeHtml(req.email)} · ${escapeHtml(roleLabel(req.requested_role))}</div>
      </div>
    `);

    renderList("home-tickets", state.tickets.slice(0, 6), t("noTickets"), (ticket) => `
      <div class="list-card">
        <div class="list-title">${escapeHtml(ticket.ticket_number)} · ${escapeHtml(ticket.title)}</div>
        <div class="list-sub">${escapeHtml(ticket.device_name || t("noDevice"))} · ${escapeHtml(ticket.status)}</div>
      </div>
    `);
  }

  function renderAdmin() {
    const roleSelect = document.getElementById("req-role");
    if (roleSelect) {
      const roles = isSuperUser()
        ? [["bartender", t("bartender")], ["guest", t("guest")], ["admin", t("admin")], ["super_user", t("superUser")]]
        : [["bartender", t("bartender")], ["guest", t("guest")]];
      roleSelect.innerHTML = roles.map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
    }

    renderList("approval-list", state.approvals, t("noRequests"), (request) => `
      <div class="list-card">
        <div class="list-head">
          <div><div class="list-title">${escapeHtml(request.first_name)} ${escapeHtml(request.last_name)}</div><div class="list-sub">${escapeHtml(request.email)} · ${escapeHtml(request.phone)}</div></div>
          <span class="badge-soft ${badgeClass(request.status)}">${escapeHtml(request.status)}</span>
        </div>
        ${request.status === "pending" ? `<div class="inline-actions"><select id="approval-device-${request.id}">${deviceOptions(true)}</select><button class="mini-btn primary" data-approve="${request.id}">${t("approve")}</button><button class="mini-btn danger" data-reject="${request.id}">${t("reject")}</button></div>` : ""}
      </div>
    `);

    renderList("user-directory-list", state.users, t("noVisibleUsers"), (user) => `
      <div class="list-card">
        <div class="list-head">
          <div style="display:flex;gap:12px;align-items:center">
            <div class="bt-av" style="background:${avatarColor(user.role)}">${escapeHtml(initials(user.full_name))}</div>
            <div><div class="list-title">${escapeHtml(user.full_name)}</div><div class="list-sub">${escapeHtml(user.email)} · ${escapeHtml(user.phone || t("noPhone"))}</div></div>
          </div>
          <span class="badge-soft ${badgeClass(user.status)}">${escapeHtml(roleLabel(user.role))}</span>
        </div>
        <div class="kv"><span class="k">${t("assignedDevices")}</span><span class="v">${escapeHtml(user.assigned_devices || t("noAssignedDevices"))}</span></div>
      </div>
    `);
  }

  function renderDevices() {
    const owner = document.getElementById("device-owner");
    const selector = document.getElementById("settings-disp");
    const ticketDevice = document.getElementById("ticket-device");
    const tabs = document.getElementById("settings-device-tabs");
    if (owner) owner.innerHTML = activeUsers().map((user) => `<option value="${user.id}">${escapeHtml(user.full_name)} · ${escapeHtml(roleLabel(user.role))}</option>`).join("");
    if (selector) selector.innerHTML = deviceOptions();
    if (ticketDevice) ticketDevice.innerHTML = deviceOptions(true);
    if (state.selectedDeviceId && selector) selector.value = String(state.selectedDeviceId);
    if (tabs) {
      tabs.innerHTML = state.devices.length
        ? `<div style="display:flex;flex-wrap:wrap;gap:10px">${state.devices.map((device) => `
            <button
              class="mini-btn ${String(state.selectedDeviceId) === String(device.id) ? "primary" : "secondary"}"
              type="button"
              data-select-device="${device.id}"
              style="display:flex;align-items:center;gap:10px;padding:12px 16px;border-radius:16px"
            >
              <span style="display:flex;flex-direction:column;align-items:flex-start;text-align:left">
                <span style="font-weight:800">${escapeHtml(device.name)}</span>
                <span style="font-size:12px;opacity:.8">${escapeHtml(device.code)}</span>
              </span>
              <span class="badge-soft ${badgeClass(device.status || "offline")}" style="margin:0">${escapeHtml(statusLabel(device.status || "offline"))}</span>
            </button>
          `).join("")}</div>`
        : `<div class="empty-box">${t("noDevices")}</div>`;
    }

    renderList("device-directory", state.devices, t("noDevices"), (device) => `
      <div class="list-card">
        <div class="list-head">
          <div><div class="list-title">${escapeHtml(device.name)}</div><div class="list-sub">${escapeHtml(device.code)} · ${escapeHtml(device.location_name || t("noData"))}</div></div>
          <span class="badge-soft ${badgeClass(device.status)}">${escapeHtml(statusLabel(device.status || "offline"))}</span>
        </div>
        <div class="kv"><span class="k">RX</span><span class="v mono">${escapeHtml(device.receive_topic || "-")}</span></div>
        <div class="kv"><span class="k">TX</span><span class="v mono">${escapeHtml(device.send_topic || "-")}</span></div>
        <div class="kv"><span class="k">${t("recipePublishTopic")}</span><span class="v mono">${escapeHtml(device.recipe_publish_topic || "-")}</span></div>
        <div class="inline-actions"><button class="mini-btn secondary" data-edit-device="${device.id}">${t("edit")}</button><button class="mini-btn secondary" data-select-device="${device.id}">${t("selectDevice")}</button></div>
      </div>
    `);
  }

  function renderDeviceDetails() {
    const node = document.getElementById("device-detail-panel");
    if (!node) return;
    const device = selectedDevice();
    if (!device) {
      node.innerHTML = `<div class="empty-box">${t("noDeviceSelected")}</div>`;
      return;
    }

    const tap = state.tapDrafts[state.activeTapNumber] || state.tapDrafts[1];
    const editableRecipes = canEditRecipes();
    const assignableUsers = isSuperUser();
    const recipe = tap || {
      mbb_percent: 0,
      d_hops_percent: 0,
      alcohol_percent: 0,
      na_d_hops_percent: 0,
    };
    const globalPurity = clampRecipeField(device.alcohol_purity_percent || 0, "purity");
    const purityVolumeMl = Math.max(1, Number(device.alcohol_purity_volume_ml || 4000));
    const ui = getDisplayUiConfig(state.visualDraft || device.ui_config);
    node.innerHTML = `
      <div class="kv"><span class="k">${t("code")}</span><span class="v">${escapeHtml(device.code)}</span></div>
      <div class="kv"><span class="k">RX</span><span class="v mono">${escapeHtml(device.receive_topic || "-")}</span></div>
      <div class="kv"><span class="k">TX</span><span class="v mono">${escapeHtml(device.send_topic || "-")}</span></div>
      <div class="kv"><span class="k">${t("recipePublishTopic")}</span><span class="v mono">${escapeHtml(device.recipe_publish_topic || "-")}</span></div>
      ${assignableUsers ? `
        <div class="tf"><label>${t("assignUserToDevice")}</label><select id="assign-user-select">${activeUsers().map((user) => `<option value="${user.id}">${escapeHtml(user.full_name)} · ${escapeHtml(roleLabel(user.role))}</option>`).join("")}</select></div>
        <div class="btn-row"><button class="btn btn-p" id="assign-device-btn" type="button">${t("assignDevice")}</button></div>
        <div class="list-sub" style="margin-top:10px">${t("assignedUsers")}</div>
        ${(device.assigned_users || []).length ? device.assigned_users.map((user) => `<span class="badge-soft badge-info" style="margin:6px 6px 0 0">${escapeHtml(user.full_name)}</span>`).join("") : `<div class="empty-box">${t("noAssignedUsers")}</div>`}
      ` : ""}
      <div class="tap-layout">
        <div class="tap-hero">
          <div class="tap-figure">
            ${ui.top_image ? `<img class="head-image" src="${escapeHtml(ui.top_image)}" alt="top"/>` : `<div class="tap-head"></div>`}
            <div class="tap-grid">
              ${[1, 2, 3, 4].map((num) => `
                <button class="tap-button ${state.activeTapNumber === num ? "active" : ""}" type="button" data-tap-select="${num}">
                  ${ui.tap_images[num] ? `<img class="tap-image" src="${escapeHtml(ui.tap_images[num])}" alt="tap ${num}"/>` : `<div class="tap-nozzle"></div>`}
                  <div class="tap-tag">${t("tap")} ${num}</div>
                </button>
              `).join("")}
            </div>
          </div>
        </div>
        <div class="recipe-panel">
          <div class="list-head" style="margin-bottom:8px">
            <div class="recipe-title">${t("tap")} ${tap.tap_number}</div>
          </div>
          <div class="list-sub" style="margin:-4px 0 14px">${t("sharedRecipeIntro")}</div>
          <div class="tap-grid">
            <div class="tf" style="grid-column:1/-1">
              ${sliderField("mbb", recipe.mbb_percent, 25, editableRecipes)}
              ${sliderField("dhops", recipe.d_hops_percent, 10, editableRecipes)}
              ${sliderField("alcohol", recipe.alcohol_percent, 10, editableRecipes)}
              <div class="recipe-highlight">
                <div class="recipe-highlight-title">${t("dhopsNonAlcoholic")}</div>
                <div class="recipe-highlight-sub">${t("dhopsNonAlcoholicSub")}</div>
                ${sliderField("na_dhops", recipe.na_d_hops_percent, 10, editableRecipes)}
              </div>
            </div>
          </div>
          ${editableRecipes ? `<div class="btn-row"><button class="btn btn-p" id="save-taps-btn" type="button">${t("saveRecipe")}</button></div>` : ""}
          <div id="tap-feedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600"></div>
          <div class="recipe-highlight" style="margin-top:18px">
            <div class="recipe-highlight-title">${t("alcoholPurityGlobal")}</div>
            <div class="recipe-highlight-sub">${t("alcoholPurityGlobalSub")}</div>
            <div class="tf">
              <label>${t("alcoholConcentration")} (0-99)</label>
              <div class="slider-wrap">
                <input type="range" min="0" max="99" step="1" value="${globalPurity}" id="device-purity-slider" ${editableRecipes ? "" : "disabled"}/>
                <input type="number" min="0" max="99" step="1" value="${globalPurity}" id="device-purity-number" ${editableRecipes ? "" : "disabled"}/>
              </div>
            </div>
            <div class="tf">
              <label>${t("bagVolumeMl")}</label>
              <input type="number" value="${purityVolumeMl}" id="device-purity-volume" readonly />
              <div class="list-sub">${t("bagVolumeFixed")}</div>
            </div>
            ${editableRecipes ? `<div class="btn-row"><button class="btn btn-s" id="save-purity-btn" type="button">${t("saveAlcoholPurity")}</button></div>` : ""}
            <div id="purity-feedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600"></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSettingsDeviceHeader() {
    const node = document.getElementById("settings-device-header");
    if (!node) return;
    const device = selectedDevice();
    if (!device) {
      node.innerHTML = "";
      return;
    }
    const tap = state.tapDrafts[state.activeTapNumber] || state.tapDrafts[1] || { tap_number: 1 };
    node.innerHTML = `
      <div class="device-sticky-bar">
        <div>
          <div class="device-sticky-name">${escapeHtml(device.name)}</div>
          <div class="device-sticky-sub">${escapeHtml(device.code)} · ${escapeHtml(device.location_name || t("noData"))}</div>
        </div>
        <div class="device-sticky-chip">${t("tap")} ${tap.tap_number}</div>
      </div>
    `;
  }

  function renderVisualEditor() {
    const node = document.getElementById("visual-editor-panel");
    if (!node) return;
    const device = selectedDevice();
    if (!device) {
      node.innerHTML = `<div class="empty-box">${t("noDeviceSelected")}</div>`;
      return;
    }
    const ui = getDisplayUiConfig(state.visualDraft || device.ui_config);
    if (!isSuperUser()) {
      node.innerHTML = `<div class="empty-box">${t("visualEditorSub")}</div>`;
      return;
    }
    const visualSlot = (label, inputId, clearKey, saveKey, preview) => `
      <div class="tf">
        <label>${label}</label>
        <input type="file" id="${inputId}" accept="image/*"/>
        <div class="inline-actions">
          <button class="mini-btn secondary" type="button" data-pick-file="${inputId}">${t("uploadImage")}</button>
          <button class="mini-btn danger" type="button" data-clear-visual="${clearKey}">${t("clearImage")}</button>
          <button class="mini-btn primary" type="button" data-save-visual="${saveKey}">${t("saveImage")}</button>
        </div>
        ${preview ? `<img class="tap-image" src="${escapeHtml(preview)}" alt="${escapeHtml(label)}"/>` : `<div class="empty-box">${t("noData")}</div>`}
      </div>
    `;
    node.innerHTML = `
      <div class="app-grid">
        ${visualSlot(t("topImage"), "visual-top-file", "top", "top", ui.top_image)}
        ${visualSlot(`${t("tapImage")} 1`, "visual-tap-file-1", "tap-1", "tap-1", ui.tap_images[1])}
        ${visualSlot(`${t("tapImage")} 2`, "visual-tap-file-2", "tap-2", "tap-2", ui.tap_images[2])}
        ${visualSlot(`${t("tapImage")} 3`, "visual-tap-file-3", "tap-3", "tap-3", ui.tap_images[3])}
        ${visualSlot(`${t("tapImage")} 4`, "visual-tap-file-4", "tap-4", "tap-4", ui.tap_images[4])}
      </div>
      <div id="visual-feedback" style="display:none;margin-top:10px;padding:10px 12px;border-radius:10px;font-size:12px;font-weight:600"></div>
    `;
  }

  function sliderField(kind, value, max, editable = true) {
    const labels = {
      mbb: `${t("mbb")} (0-${max})`,
      dhops: `${t("dhops")} (0-${max})`,
      alcohol: `${t("alcohol")} (0-${max})`,
      purity: `${t("purity")} (0-${max})`,
      na_dhops: `${t("dhopsNonAlcoholic")} (0-${max})`,
    };
    const normalized = clampRecipeField(value, sliderKindToClampKind(kind));
    return `
      <div class="tf">
        <label>${labels[kind]}</label>
        <div class="slider-wrap">
          <input type="range" min="0" max="${max}" step="1" value="${normalized}" data-slider="${kind}" ${editable ? "" : "disabled"}/>
          <input type="number" min="0" max="${max}" step="1" value="${normalized}" data-number="${kind}" ${editable ? "" : "disabled"}/>
        </div>
      </div>
    `;
  }

  function renderMqtt() {
    if (!canManageMqtt()) {
      const box = document.getElementById("mqtt-messages-box");
      if (box) box.innerHTML = "";
      return;
    }
    const node = document.getElementById("mqtt-status-box");
    const mqtt = state.dashboard?.mqtt || {};
    const config = mqtt.config || {};
    if (node) {
      node.innerHTML = `
        <div class="kv"><span class="k">${t("status")}</span><span class="v">${mqtt.status?.connected ? t("connected") : t("disconnected")}</span></div>
        <div class="kv"><span class="k">${t("endpoint")}</span><span class="v mono">${escapeHtml(config.endpoint || t("noData"))}</span></div>
        <div class="kv"><span class="k">${t("clientId")}</span><span class="v mono">${escapeHtml(config.client_id || "-")}</span></div>
      `;
    }
    fillValue("mqtt-name", config.name || "");
    fillValue("mqtt-endpoint", config.endpoint || "");
    fillValue("mqtt-client-id", config.client_id || "");
    fillValue("mqtt-region", config.region || "");
    fillValue("mqtt-username", config.username || "");
    fillValue("mqtt-publish-topic", config.publish_topic || "");
    fillValue("mqtt-subscribe-topic", config.subscribe_topic || "");
    if (!qs("#mqtt-send-topic")?.value) fillValue("mqtt-send-topic", selectedDevice()?.send_topic || "");

    renderList("mqtt-messages-box", state.mqttMessages.slice(0, 12), t("noMessages"), (message) => `
      <div class="list-card">
        <div class="list-head"><div class="list-title mono">${escapeHtml(message.topic)}</div><span class="badge-soft ${message.direction === "received" ? "badge-info" : "badge-ok"}">${escapeHtml(statusLabel(message.direction))}</span></div>
        <div class="list-sub">${escapeHtml(message.device_name || t("noDevice"))} · ${escapeHtml(message.created_at || "")}</div>
        <div class="list-sub mono">${escapeHtml(String(message.payload).slice(0, 220))}</div>
      </div>
    `);
  }

  function renderLibrary() {
    const editor = document.getElementById("template-editor");
    const table = document.getElementById("template-table");
    if (!editor || !table) return;

    if (isSuperUser()) {
      const current = state.templates.find((item) => item.id === state.editingTemplateId);
      editor.innerHTML = `
        <div class="tf-row">
          <div class="tf"><label>${t("libraryLabel")}</label><input id="template-label" type="text" value="${escapeHtml(current?.label || "")}"/></div>
          <div class="tf"><label>${t("libraryMeaning")}</label><input id="template-description" type="text" value="${escapeHtml(current?.description || "")}"/></div>
        </div>
        <div class="tf"><label>${t("libraryPayload")}</label><textarea id="template-payload" class="mono">${escapeHtml(current?.payload || "")}</textarea></div>
        <div class="btn-row"><button class="btn btn-p" id="save-template-btn" type="button">${state.editingTemplateId ? t("updateTemplate") : t("createTemplate")}</button><button class="btn btn-s" id="reset-template-btn" type="button">${t("newDevice")}</button></div>
      `;
    } else {
      editor.innerHTML = "";
    }

    table.innerHTML = state.templates.length ? `
      <table class="library-table">
        <thead><tr><th>${t("libraryLabel")}</th><th>${t("libraryMeaning")}</th><th>${t("libraryPayload")}</th><th>${t("actions")}</th></tr></thead>
        <tbody>
          ${state.templates.map((item) => `
            <tr>
              <td>${escapeHtml(item.label)}</td>
              <td>${escapeHtml(item.description)}</td>
              <td><code class="mono">${escapeHtml(String(item.payload).slice(0, 120))}</code></td>
              <td>
                <div class="inline-actions">
                  <button class="mini-btn secondary" type="button" data-copy-template="${item.id}">${t("copy")}</button>
                  ${isSuperUser() ? `<button class="mini-btn secondary" type="button" data-edit-template="${item.id}">${t("edit")}</button><button class="mini-btn danger" type="button" data-delete-template="${item.id}">${t("remove")}</button>` : ""}
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    ` : `<div class="empty-box">${t("noLibrary")}</div>`;
  }

  function renderTickets() {
    const assigneeWrap = document.getElementById("ticket-assignee-wrap");
    if (assigneeWrap) {
      const assignableUsers = activeUsers().filter((user) => user.role !== "guest");
      assigneeWrap.innerHTML = isSuperUser()
        ? `<div class="tf"><label>${t("assignedTo")}</label><select id="ticket-assignee"><option value="">${t("noData")}</option>${assignableUsers.map((user) => `<option value="${user.id}">${escapeHtml(user.full_name)} · ${escapeHtml(roleLabel(user.role))}</option>`).join("")}</select></div>`
        : "";
    }
    renderList("ticket-list", state.tickets, t("noTicketRecords"), (ticket) => `
      <div class="list-card">
        <div class="list-head">
          <div><div class="list-title">${escapeHtml(ticket.ticket_number)} · ${escapeHtml(ticket.title)}</div><div class="list-sub">${escapeHtml(ticket.device_name || t("noDevice"))} · ${escapeHtml(ticket.category)}</div></div>
          <span class="badge-soft ${ticket.priority === "critical" ? "badge-off" : ticket.priority === "high" ? "badge-pending" : "badge-info"}">${escapeHtml(ticket.priority)}</span>
        </div>
        <div class="list-sub">${escapeHtml(ticket.description)}</div>
        <div class="kv"><span class="k">${t("status")}</span><span class="v">${escapeHtml(ticket.status)}</span></div>
        ${ticket.assigned_to_name ? `<div class="kv"><span class="k">${t("assignedTo")}</span><span class="v">${escapeHtml(ticket.assigned_to_name)}</span></div>` : ""}
        ${ticket.assigned_by_name ? `<div class="kv"><span class="k">${t("assignedBy")}</span><span class="v">${escapeHtml(ticket.assigned_by_name)}</span></div>` : ""}
        ${ticket.completed_by_name ? `<div class="kv"><span class="k">${t("completedBy")}</span><span class="v">${escapeHtml(ticket.completed_by_name)}</span></div>` : ""}
        ${Number(ticket.needs_super_notification || 0) ? `<div class="badge-soft badge-pending" style="margin-top:10px">${t("pendingReviewNotice")}</div>` : ""}
        ${isSuperUser() ? `<div class="inline-actions"><button class="mini-btn secondary" data-ticket-status="${ticket.id}:in_review">${t("review")}</button><button class="mini-btn primary" data-ticket-status="${ticket.id}:resolved">${t("resolve")}</button><button class="mini-btn danger" data-ticket-status="${ticket.id}:closed">${t("close")}</button></div>` : (Number(ticket.assigned_to_user_id || 0) === Number(state.user?.id || 0) && !["resolved", "closed"].includes(ticket.status) ? `<div class="inline-actions"><button class="mini-btn primary" data-ticket-status="${ticket.id}:resolved">${t("markCompleted")}</button></div>` : "")}
      </div>
    `);
  }

  function renderModules() {
    renderList("m1-devices", state.devices, t("noDevices"), (device) => `
      <div class="list-card">
        <div class="list-title">${escapeHtml(device.name)}</div>
        <div class="kv"><span class="k">RX</span><span class="v mono">${escapeHtml(device.receive_topic || "-")}</span></div>
        <div class="kv"><span class="k">TX</span><span class="v mono">${escapeHtml(device.send_topic || "-")}</span></div>
      </div>
    `);

    const recipeDevice = selectedDevice();
    document.getElementById("m1-recipe").innerHTML = recipeDevice
      ? `
        <div class="list-card" style="margin-bottom:12px">
          <div class="list-title">${t("alcoholPurityGlobal")}</div>
          <div class="kv"><span class="k">${t("purity")}</span><span class="v">${escapeHtml(String(recipeDevice.alcohol_purity_percent ?? 0))}</span></div>
        </div>
        ${(recipeDevice.tap_recipes || []).map((tap) => `
          <div class="list-card">
            <div class="list-title">${t("tap")} ${tap.tap_number}</div>
            <div class="kv"><span class="k">${t("mbb")}</span><span class="v">${tap.mbb_percent}</span></div>
            <div class="kv"><span class="k">${t("dhops")}</span><span class="v">${tap.d_hops_percent}</span></div>
            <div class="kv"><span class="k">${t("alcohol")}</span><span class="v">${tap.alcohol_percent}</span></div>
          </div>
        `).join("")}
      `
      : `<div class="empty-box">${t("noDeviceSelected")}</div>`;

    const consumptionSelector = document.getElementById("m2-device-select");
    if (consumptionSelector) {
      consumptionSelector.innerHTML = deviceOptions(false);
      if (!state.selectedConsumptionDeviceId) state.selectedConsumptionDeviceId = state.selectedDeviceId || state.devices[0]?.id || null;
      if (state.selectedConsumptionDeviceId) consumptionSelector.value = String(state.selectedConsumptionDeviceId);
    }
    const consumptionDevice = state.devices.find((device) => String(device.id) === String(state.selectedConsumptionDeviceId || state.selectedDeviceId)) || state.devices[0] || null;
    const panels = document.getElementById("m2-consumption-panels");
    if (panels) {
      if (!consumptionDevice) {
        panels.innerHTML = `<div class="empty-box">${t("noDevices")}</div>`;
      } else if (!canViewConsumption()) {
        panels.innerHTML = `<div class="empty-box">${t("noData")}</div>`;
      } else {
        const metrics = getConsumptionMetrics(consumptionDevice);
        const metricCard = (label, value, suffix, note = "") => `
          <div class="consumption-metric">
            <div class="consumption-metric-label">${label}</div>
            <div class="consumption-metric-value">${value}${suffix}</div>
            <div class="consumption-metric-note">${note || t("panelConsumptionSub")}</div>
          </div>
        `;
        panels.innerHTML = `
          <div class="card" style="margin-bottom:14px">
            <div class="card-title">${escapeHtml(consumptionDevice.name)}</div>
            <div class="card-sub">${escapeHtml(consumptionDevice.code)} · ${escapeHtml(consumptionDevice.location_name || t("noData"))}</div>
            <div class="consumption-grid">
              <div class="consumption-panel served">
                <div class="card-title">${t("servedMlTitle")}</div>
                <div class="card-sub">${t("servedMlSub")}</div>
                <div class="consumption-metric-grid">
                  ${metricCard(t("water"), metrics.served.water, " ml", metrics.note)}
                  ${metricCard(t("sparklingWater"), metrics.served.sparkling, " ml", metrics.note)}
                  ${metricCard("Tap 1", metrics.served.tap1, " ml", metrics.note)}
                  ${metricCard("Tap 2", metrics.served.tap2, " ml", metrics.note)}
                  ${metricCard("Tap 3", metrics.served.tap3, " ml", metrics.note)}
                  ${metricCard("Tap 4", metrics.served.tap4, " ml", metrics.note)}
                </div>
              </div>
              <div class="consumption-panel stock">
                <div class="card-title">${t("concentrateRemainingTitle")}</div>
                <div class="card-sub">${t("concentrateRemainingSub")}</div>
                <div class="consumption-metric-grid">
                  ${metricCard("MBB1", metrics.remaining.mbb1, "%", metrics.note)}
                  ${metricCard("MBB2", metrics.remaining.mbb2, "%", metrics.note)}
                  ${metricCard("MBB3", metrics.remaining.mbb3, "%", metrics.note)}
                  ${metricCard("MBB4", metrics.remaining.mbb4, "%", metrics.note)}
                  ${metricCard("D-hops", metrics.remaining.dhops, "%", metrics.note)}
                  ${metricCard("Alcohol", metrics.remaining.alcohol, "%", metrics.note)}
                </div>
              </div>
            </div>
          </div>
        `;
      }
    }

    if (canViewConsumption()) {
      renderList("m2-messages", state.mqttMessages.filter((msg) => msg.direction === "received" && (!consumptionDevice || String(msg.device_id) === String(consumptionDevice.id))), t("noMessages"), (message) => `
      <div class="list-card">
        <div class="list-title mono">${escapeHtml(message.topic)}</div>
        <div class="list-sub mono">${escapeHtml(String(message.payload).slice(0, 180))}</div>
      </div>
    `);

    renderList("m3-finance", state.devices, t("noDevices"), (device) => `
      <div class="list-card">
        <div class="list-title">${escapeHtml(device.name)}</div>
        <div class="kv"><span class="k">revenue_today</span><span class="v">$${Number(device.revenue_today || 0)}</span></div>
        <div class="kv"><span class="k">servings_today</span><span class="v">${Number(device.servings_today || 0)}</span></div>
      </div>
    `);

    renderList("m4-users", state.users, t("noVisibleUsers"), (user) => `
      <div class="list-card">
        <div class="list-title">${escapeHtml(user.full_name)}</div>
        <div class="kv"><span class="k">${t("role")}</span><span class="v">${escapeHtml(roleLabel(user.role))}</span></div>
        <div class="kv"><span class="k">${t("assignedDevices")}</span><span class="v">${escapeHtml(user.assigned_devices || t("noAssignedDevices"))}</span></div>
      </div>
    `);

    renderList("m4-tickets", state.tickets, t("noTicketRecords"), (ticket) => `
      <div class="list-card">
        <div class="list-title">${escapeHtml(ticket.ticket_number)} · ${escapeHtml(ticket.title)}</div>
        <div class="list-sub">${escapeHtml(ticket.status)} · ${escapeHtml(ticket.device_name || t("noDevice"))}</div>
      </div>
    `);
    } else {
      ["m2-messages", "m3-finance", "m4-users", "m4-tickets"].forEach((id) => {
        const node = document.getElementById(id);
        if (node) node.innerHTML = `<div class="empty-box">${t("noData")}</div>`;
      });
    }
  }

  function renderRoleVisibility() {
    const hasAssignedDevices = (state.devices || []).length > 0;
    const visibility = {
      home: hasAssignedDevices,
      m1: hasAssignedDevices,
      m2: hasAssignedDevices,
      m3: hasAssignedDevices,
      m4: hasAssignedDevices,
      m5: true,
      admin: canManageUsers(),
      settings: true,
    };

    ["home", "m1", "m2", "m3", "m4", "m5", "admin", "settings"].forEach((target) => {
      const nav = navByTarget(target);
      if (nav) nav.style.display = visibility[target] ? "flex" : "none";
    });

    const activePage = document.querySelector(".page.active");
    const activeId = activePage?.id?.replace("page-", "");
    if (activeId && !visibility[activeId]) {
      const fallback = visibility.home ? "home" : visibility.settings ? "settings" : "m5";
      const fallbackNav = navByTarget(fallback);
      showPage(fallback, fallbackNav);
    }
  }

  async function loadAll() {
    const dashboard = await api("/api/dashboard");
    const isSuper = dashboard?.user?.role === "super_user";
    const [users, approvals, devices, tickets, messages, library, sbtAudit] = await Promise.all([
      api("/api/users").catch(() => ({ users: [] })),
      api("/api/approvals").catch(() => ({ approvals: [] })),
      api("/api/devices"),
      api("/api/tickets"),
      api("/api/mqtt/messages").catch(() => ({ messages: [] })),
      api("/api/mqtt/library").catch(() => ({ templates: [] })),
      isSuper ? api("/api/audit/sbt").catch(() => ({ logs: [] })) : Promise.resolve({ logs: [] }),
    ]);

    state.dashboard = dashboard;
    state.user = dashboard.user;
    state.users = users.users || [];
    state.approvals = approvals.approvals || [];
    state.devices = devices.devices || [];
    state.tickets = tickets.tickets || [];
    state.mqttMessages = messages.messages || [];
    state.templates = library.templates || [];
    state.sbtAuditLogs = sbtAudit.logs || [];

    if (!state.selectedDeviceId && state.devices[0]) state.selectedDeviceId = state.devices[0].id;
    if (state.selectedDeviceId && !state.devices.some((device) => String(device.id) === String(state.selectedDeviceId))) {
      state.selectedDeviceId = state.devices[0]?.id || null;
    }
    if (!state.selectedConsumptionDeviceId && state.devices[0]) state.selectedConsumptionDeviceId = state.selectedDeviceId || state.devices[0].id;
    if (state.selectedConsumptionDeviceId && !state.devices.some((device) => String(device.id) === String(state.selectedConsumptionDeviceId))) {
      state.selectedConsumptionDeviceId = state.selectedDeviceId || state.devices[0]?.id || null;
    }
    ensureDrafts();

    const userName = qs(".user-name");
    const userRole = qs(".user-role");
    const userAv = qs(".user-av");
    if (userName) userName.textContent = state.user.full_name;
    if (userRole) userRole.textContent = `${roleLabel(state.user.role)} · ${state.user.email}`;
    if (userAv) userAv.textContent = initials(state.user.full_name);

    renderRoleVisibility();
    renderSettingsAccess();
    renderProfile();
    renderHome();
    renderAdmin();
    renderDevices();
    renderSettingsDeviceHeader();
    renderDeviceDetails();
    renderVisualEditor();
    renderMqtt();
    renderLibrary();
    renderTickets();
    renderModules();
    fillDeviceForm(state.editingDeviceId);
  }

  function fillDeviceForm(deviceId) {
    state.editingDeviceId = deviceId || null;
    const device = state.devices.find((item) => item.id === deviceId);
    fillValue("device-code", device?.code || "");
    fillValue("device-name", device?.name || "");
    fillValue("device-city", device?.city || "");
    fillValue("device-location", device?.location_name || "");
    fillValue("device-send-topic", device?.send_topic || "");
    fillValue("device-receive-topic", device?.receive_topic || "");
    fillValue("device-recipe-topic", device?.recipe_publish_topic || "");
    fillValue("device-purity-topic", device?.alcohol_purity_publish_topic || "");
    fillValue("device-owner", device?.owner_user_id || state.user?.id || "");
    fillValue("device-message-config", prettyJson(device?.message_config || ""));
    state.visualDraft = parseUiConfig(device?.ui_config || null);
  }

  function fillValue(id, value) {
    const node = document.getElementById(id);
    if (node) node.value = value;
  }

  function prettyJson(value) {
    try {
      if (!value) return "";
      return JSON.stringify(typeof value === "string" ? JSON.parse(value) : value, null, 2);
    } catch (error) {
      return String(value || "");
    }
  }

  function text(id, value) {
    const node = document.getElementById(id);
    if (node) node.textContent = String(value);
  }

  function renderList(id, items, emptyText, renderer) {
    const node = document.getElementById(id);
    if (!node) return;
    node.innerHTML = items.length ? items.map(renderer).join("") : `<div class="empty-box">${emptyText}</div>`;
  }

  function auditActionLabel(actionType) {
    return {
      login: t("auditLogin"),
      mqtt_publish: t("auditMqttPublish"),
      recipe_publish: t("auditRecipePublish"),
      alcohol_purity_publish: t("auditAlcoholPurityPublish"),
    }[actionType] || actionType || t("noData");
  }

  function formatAuditDate(value) {
    if (!value) return t("noData");
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString(window.LANG === "es" ? "es-CO" : "en-US");
  }

  function formatAuditPayload(payload) {
    if (!payload) return "";
    try {
      const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
      return JSON.stringify(parsed, null, 2);
    } catch (error) {
      return String(payload);
    }
  }

  function badgeClass(status) {
    if (["online", "approved", "active", "resolved"].includes(status)) return "badge-ok";
    if (["pending", "warning", "high"].includes(status)) return "badge-pending";
    if (["offline", "rejected", "critical", "closed"].includes(status)) return "badge-off";
    return "badge-info";
  }

  function avatarColor(role) {
    return {
      super_user: "var(--rd)",
      admin: "var(--or)",
      bartender: "var(--te)",
      guest: "var(--md)",
    }[role] || "var(--md)";
  }

  function activeUsers() {
    return state.users.filter((user) => user.status === "active");
  }

  function deviceOptions(includeEmpty) {
    const first = includeEmpty ? `<option value="">${t("noDevice")}</option>` : `<option value="">${t("selectDevice")}</option>`;
    return first + state.devices.map((device) => `<option value="${device.id}">${escapeHtml(device.name)} · ${escapeHtml(device.code)}</option>`).join("");
  }

  async function login() {
    try {
      const result = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: document.getElementById("em").value,
          password: document.getElementById("pw").value,
        }),
      });
      setSession(result.token);
      document.getElementById("loginErr").style.display = "none";
      document.getElementById("loginScreen").style.display = "none";
      document.getElementById("mainApp").style.display = "flex";
      renderShell();
      await loadAll();
    } catch (error) {
      const box = document.getElementById("loginErr");
      box.textContent = error.message;
      box.style.display = "block";
    }
  }

  function logout() {
    setSession("");
    state.user = null;
    document.getElementById("mainApp").style.display = "none";
    document.getElementById("loginScreen").style.display = "flex";
  }

  async function submitApprovalRequest() {
    try {
      const result = await api("/api/users", {
        method: "POST",
        body: JSON.stringify({
          firstName: qs("#req-first-name").value.trim(),
          lastName: qs("#req-last-name").value.trim(),
          email: qs("#req-email").value.trim(),
          phone: qs("#req-phone").value.trim(),
          role: qs("#req-role").value,
          password: qs("#req-password").value,
        }),
      });
      if (result?.user) {
        state.users = [result.user, ...(state.users || []).filter((item) => item.id !== result.user.id)];
        renderAdmin();
      }
      showFeedback("approval-feedback", t("saveOk"), true);
      ["req-first-name", "req-last-name", "req-email", "req-phone", "req-password"].forEach((id) => fillValue(id, ""));
      try {
        await loadAll();
      } catch (error) {}
    } catch (error) {
      showFeedback("approval-feedback", error.message, false);
    }
  }

  async function saveDevice() {
    if (!canManageDevices()) return;
    try {
      const rawMap = qs("#device-message-config").value.trim();
      const formDevice = state.devices.find((item) => String(item.id) === String(state.editingDeviceId)) || selectedDevice();
      const payload = {
        code: qs("#device-code").value.trim(),
        name: qs("#device-name").value.trim(),
        city: qs("#device-city").value.trim(),
        locationName: qs("#device-location").value.trim(),
        sendTopic: qs("#device-send-topic").value.trim(),
        receiveTopic: qs("#device-receive-topic").value.trim(),
        recipePublishTopic: qs("#device-recipe-topic").value.trim(),
        alcoholPurityPercent: Number(formDevice?.alcohol_purity_percent || 0),
        alcoholPurityPublishTopic: qs("#device-purity-topic").value.trim(),
        ownerUserId: qs("#device-owner").value,
        messageConfig: rawMap ? JSON.parse(rawMap) : null,
        uiConfig: state.visualDraft,
      };
      if (state.editingDeviceId) {
        await api(`/api/devices/${state.editingDeviceId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await api("/api/devices", { method: "POST", body: JSON.stringify(payload) });
      }
      showFeedback("device-feedback", t("saveOk"), true);
      state.editingDeviceId = null;
      await loadAll();
      fillDeviceForm(null);
    } catch (error) {
      showFeedback("device-feedback", error.message, false);
    }
  }

  async function saveTapRecipes() {
    const device = selectedDevice();
    if (!device || !canEditRecipes()) return;
    try {
      const result = await api(`/api/devices/${device.id}/taps`, {
        method: "PUT",
        body: JSON.stringify({
          activeTapNumber: state.activeTapNumber,
          publishRecipe: true,
          taps: [1, 2, 3, 4].map((tapNumber) => ({
            tap_number: tapNumber,
            mbb_percent: clampRecipeField(state.tapDrafts[tapNumber]?.mbb_percent || 0, "mbb"),
            d_hops_percent: clampRecipeField(state.tapDrafts[tapNumber]?.d_hops_percent || 0, "dhops"),
            alcohol_percent: clampRecipeField(state.tapDrafts[tapNumber]?.alcohol_percent || 0, "alcohol"),
            na_mbb_percent: clampRecipeField(state.tapDrafts[tapNumber]?.mbb_percent || 0, "na_mbb"),
            na_d_hops_percent: clampRecipeField(state.tapDrafts[tapNumber]?.na_d_hops_percent || 0, "na_dhops"),
          })),
        }),
      });
      const message = result.recipeTopic
        ? `${t("recipeSaved")} ${t("recipeSentTo")} ${result.recipeTopic}`
        : `${t("recipeSaved")} ${t("recipeTopicMissing")}`;
      showFeedback("tap-feedback", message, true);
      await loadAll();
    } catch (error) {
      showFeedback("tap-feedback", error.message, false);
    }
  }

  async function saveAlcoholPurity() {
    const device = selectedDevice();
    if (!device || !canEditRecipes()) return;
    try {
      const value = clampRecipeField(qs("#device-purity-number")?.value || qs("#device-purity-slider")?.value || 0, "purity");
      device.alcohol_purity_percent = value;
      await api(`/api/devices/${device.id}/alcohol-purity`, {
        method: "PUT",
        body: JSON.stringify({
          alcoholPurityPercent: value,
          publishAlcoholPurity: true,
        }),
      });
      showFeedback("purity-feedback", t("alcoholPuritySaved"), true);
      await loadAll();
    } catch (error) {
      showFeedback("purity-feedback", error.message, false);
    }
  }

  async function saveVisuals() {
    const device = selectedDevice();
    if (!device || !isSuperUser()) return;
    try {
      await api(`/api/devices/${device.id}/ui-config`, {
        method: "PUT",
        body: JSON.stringify({
          uiConfig: state.visualDraft,
        }),
      });
      showFeedback("visual-feedback", t("visualsSaved"), true);
      await loadAll();
    } catch (error) {
      showFeedback("visual-feedback", error.message, false);
    }
  }

  async function saveVisualSlot(slotKey) {
    const device = selectedDevice();
    if (!device || !state.visualDraft || !isSuperUser()) return;
    const payload = { slot: slotKey, dataUrl: "", filename: "" };
    if (slotKey === "top") {
      payload.dataUrl = state.visualDraft.top_image || "";
      payload.filename = "top-image";
    } else if (slotKey.startsWith("tap-")) {
      const tap = Number(slotKey.replace("tap-", ""));
      payload.dataUrl = state.visualDraft.tap_images[tap] || "";
      payload.filename = `tap-${tap}`;
    }
    try {
      const result = await api(`/api/devices/${device.id}/ui-image`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      state.visualDraft = parseUiConfig(result.uiConfig);
      syncSelectedDeviceUiConfig();
      renderSettingsDeviceHeader();
      renderDeviceDetails();
      renderVisualEditor();
      showFeedback("visual-feedback", t("visualsSaved"), true);
      await loadAll();
    } catch (error) {
      showFeedback("visual-feedback", error.message, false);
    }
  }

  async function assignDevice() {
    const device = selectedDevice();
    const userId = qs("#assign-user-select")?.value;
    if (!device || !userId || !isSuperUser()) return;
    await api(`/api/devices/${device.id}/assign`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    });
    await loadAll();
  }

  async function saveMqttConfig() {
    if (!canManageMqtt()) return;
    try {
      await api("/api/mqtt/config", {
        method: "POST",
        body: JSON.stringify({
          name: qs("#mqtt-name").value.trim(),
          endpoint: qs("#mqtt-endpoint").value.trim(),
          clientId: qs("#mqtt-client-id").value.trim(),
          username: qs("#mqtt-username").value.trim(),
          password: qs("#mqtt-password").value,
          publishTopic: qs("#mqtt-publish-topic").value.trim(),
          subscribeTopic: qs("#mqtt-subscribe-topic").value.trim(),
          region: qs("#mqtt-region").value.trim(),
        }),
      });
      await loadAll();
    } catch (error) {
      alert(error.message);
    }
  }

  async function connectMqtt() {
    if (!canManageMqtt()) return;
    try {
      await api("/api/mqtt/connect", { method: "POST" });
      await loadAll();
    } catch (error) {
      alert(error.message);
    }
  }

  async function sendMqttMessage() {
    if (!canManageMqtt()) return;
    try {
      let payload = qs("#mqtt-send-payload").value;
      try {
        payload = JSON.parse(payload);
      } catch (error) {}
      await api("/api/mqtt/publish", {
        method: "POST",
        body: JSON.stringify({
          topic: qs("#mqtt-send-topic").value.trim(),
          payload,
          deviceId: state.selectedDeviceId || null,
        }),
      });
      await loadAll();
    } catch (error) {
      alert(error.message);
    }
  }

  async function saveTicket() {
    try {
      await api("/api/tickets", {
        method: "POST",
        body: JSON.stringify({
          deviceId: qs("#ticket-device").value || null,
          assignedToUserId: qs("#ticket-assignee")?.value || null,
          title: qs("#ticket-title").value.trim(),
          category: qs("#ticket-category").value.trim(),
          priority: qs("#ticket-priority").value,
          description: qs("#ticket-description").value.trim(),
        }),
      });
      showFeedback("ticket-feedback", t("saveOk"), true);
      ["ticket-title", "ticket-category", "ticket-description"].forEach((id) => fillValue(id, ""));
      await loadAll();
    } catch (error) {
      showFeedback("ticket-feedback", error.message, false);
    }
  }

  async function updateTicketStatus(id, status) {
    await api(`/api/tickets/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
    await loadAll();
  }

  async function approveRequest(id) {
    await api(`/api/approvals/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({
        deviceId: qs(`#approval-device-${id}`)?.value || null,
      }),
    });
    await loadAll();
  }

  async function rejectRequest(id) {
    await api(`/api/approvals/${id}/reject`, { method: "POST" });
    await loadAll();
  }

  async function saveTemplate() {
    const payload = {
      label: qs("#template-label").value.trim(),
      description: qs("#template-description").value.trim(),
      payload: qs("#template-payload").value.trim(),
    };
    if (state.editingTemplateId) {
      await api(`/api/mqtt/library/${state.editingTemplateId}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await api("/api/mqtt/library", { method: "POST", body: JSON.stringify(payload) });
    }
    state.editingTemplateId = null;
    await loadAll();
  }

  async function deleteTemplate(id) {
    await api(`/api/mqtt/library/${id}`, { method: "DELETE" });
    if (state.editingTemplateId === id) state.editingTemplateId = null;
    await loadAll();
  }

  async function copyTemplate(id) {
    const template = state.templates.find((item) => item.id === Number(id));
    if (!template) return;
    await navigator.clipboard.writeText(String(template.payload));
    alert(t("copyDone"));
  }

  function bindEvents() {
    document.addEventListener("click", async function (event) {
      const target = event.target;
      const selectDeviceButton = target.closest("[data-select-device]");
      const editDeviceButton = target.closest("[data-edit-device]");
      const ticketStatusButton = target.closest("[data-ticket-status]");
      const tapSelectButton = target.closest("[data-tap-select]");
      const pickFileButton = target.closest("[data-pick-file]");
      const clearVisualButton = target.closest("[data-clear-visual]");
      const saveVisualButton = target.closest("[data-save-visual]");
      const approveButton = target.closest("[data-approve]");
      const rejectButton = target.closest("[data-reject]");
      const copyTemplateButton = target.closest("[data-copy-template]");
      const editTemplateButton = target.closest("[data-edit-template]");
      const deleteTemplateButton = target.closest("[data-delete-template]");
      if (target.id === "send-approval-btn") return submitApprovalRequest();
      if (target.id === "save-device-btn") return saveDevice();
      if (target.id === "reset-device-btn") {
        state.editingDeviceId = null;
        return fillDeviceForm(null);
      }
      if (target.dataset.toggleSettingsSection) {
        const section = target.dataset.toggleSettingsSection;
        state.settingsPanels[section] = !state.settingsPanels[section];
        persistSettingsPanels();
        const card = document.querySelector(`[data-settings-section="${section}"]`);
        if (card) {
          card.classList.toggle("collapsed", !state.settingsPanels[section]);
          const label = card.querySelector(".settings-toggle-label");
          if (label) label.textContent = state.settingsPanels[section] ? t("hide") : t("show");
        }
        return;
      }
      if (target.id === "save-taps-btn") return saveTapRecipes();
      if (target.id === "save-purity-btn") return saveAlcoholPurity();
      if (target.id === "assign-device-btn") return assignDevice();
      if (target.id === "save-mqtt-btn") return saveMqttConfig();
      if (target.id === "connect-mqtt-btn") return connectMqtt();
      if (target.id === "send-mqtt-btn") return sendMqttMessage();
      if (target.id === "save-ticket-btn") return saveTicket();
      if (target.id === "save-template-btn") return saveTemplate();
      if (target.id === "reset-template-btn") {
        state.editingTemplateId = null;
        return renderLibrary();
      }

      if (approveButton) return approveRequest(approveButton.dataset.approve);
      if (rejectButton) return rejectRequest(rejectButton.dataset.reject);
      if (editDeviceButton) return fillDeviceForm(Number(editDeviceButton.dataset.editDevice));
      if (selectDeviceButton) {
        state.selectedDeviceId = Number(selectDeviceButton.dataset.selectDevice);
        ensureDrafts();
        renderDevices();
        renderSettingsDeviceHeader();
        renderDeviceDetails();
        renderMqtt();
        renderModules();
        return;
      }
      if (ticketStatusButton) {
        const [id, status] = ticketStatusButton.dataset.ticketStatus.split(":");
        return updateTicketStatus(id, status);
      }
      if (tapSelectButton) {
        state.activeTapNumber = Number(tapSelectButton.dataset.tapSelect);
        renderSettingsDeviceHeader();
        renderDeviceDetails();
        return;
      }
      if (pickFileButton) {
        document.getElementById(pickFileButton.dataset.pickFile)?.click();
        return;
      }
      if (clearVisualButton) {
        if (!state.visualDraft) return;
        if (clearVisualButton.dataset.clearVisual === "top") state.visualDraft.top_image = "";
        if (clearVisualButton.dataset.clearVisual.startsWith("tap-")) {
          const tap = Number(clearVisualButton.dataset.clearVisual.replace("tap-", ""));
          if (tap >= 1 && tap <= 4) state.visualDraft.tap_images[tap] = "";
        }
        syncSelectedDeviceUiConfig();
        renderSettingsDeviceHeader();
        renderDeviceDetails();
        renderVisualEditor();
        return;
      }
      if (saveVisualButton) return saveVisualSlot(saveVisualButton.dataset.saveVisual);
      if (copyTemplateButton) return copyTemplate(copyTemplateButton.dataset.copyTemplate);
      if (editTemplateButton) {
        state.editingTemplateId = Number(editTemplateButton.dataset.editTemplate);
        return renderLibrary();
      }
      if (deleteTemplateButton) return deleteTemplate(Number(deleteTemplateButton.dataset.deleteTemplate));
    });

    document.addEventListener("change", function (event) {
      const target = event.target;
      if (target.id === "m2-device-select") {
        state.selectedConsumptionDeviceId = target.value ? Number(target.value) : null;
        renderModules();
      }
      if (target.id === "settings-disp") {
        state.selectedDeviceId = target.value ? Number(target.value) : null;
        ensureDrafts();
        renderSettingsDeviceHeader();
        renderDeviceDetails();
        renderVisualEditor();
        renderMqtt();
        renderModules();
      }
      if (target.id === "device-purity-slider" || target.id === "device-purity-number") {
        const value = clampRecipeField(target.value || 0, "purity");
        const device = selectedDevice();
        if (device) device.alcohol_purity_percent = value;
        const slider = qs("#device-purity-slider");
        const number = qs("#device-purity-number");
        if (slider) slider.value = value;
        if (number) number.value = value;
      }
      if (target.dataset.slider || target.dataset.number) updateRecipeDraftField(target);
      if (target.type === "file" && target.id.startsWith("visual-")) {
        const file = target.files?.[0];
        if (!file || !state.visualDraft) return;
        const reader = new FileReader();
        reader.onload = function () {
          const dataUrl = String(reader.result || "");
          if (target.id === "visual-top-file") state.visualDraft.top_image = dataUrl;
          if (target.id.startsWith("visual-tap-file-")) {
            const tap = Number(target.id.replace("visual-tap-file-", ""));
            if (tap >= 1 && tap <= 4) state.visualDraft.tap_images[tap] = dataUrl;
          }
          syncSelectedDeviceUiConfig();
          renderDeviceDetails();
          renderVisualEditor();
        };
        reader.readAsDataURL(file);
      }
    });

    document.addEventListener("input", function (event) {
      const target = event.target;
      if (target.id === "device-purity-slider" || target.id === "device-purity-number") {
        const value = clampRecipeField(target.value || 0, "purity");
        const device = selectedDevice();
        if (device) device.alcohol_purity_percent = value;
        const slider = qs("#device-purity-slider");
        const number = qs("#device-purity-number");
        if (slider) slider.value = value;
        if (number) number.value = value;
      }
      if (target.dataset.slider || target.dataset.number) updateRecipeDraftField(target);
    });

    window.doLogin = login;
    window.doLogout = logout;
    const originalSetLang = typeof window.setLang === "function" ? window.setLang.bind(window) : null;
    if (originalSetLang) {
      window.setLang = function (lang) {
        originalSetLang(lang);
        loginCopy();
        if (state.token) {
          renderShell();
          loadAll().catch(() => {});
        }
      };
    }
  }

  function mapField(kind) {
    return {
      mbb: "mbb_percent",
      dhops: "d_hops_percent",
      alcohol: "alcohol_percent",
      purity: "alcohol_purity_percent",
      na_dhops: "na_d_hops_percent",
    }[kind];
  }

  function sliderKindToClampKind(kind) {
    return {
      mbb: "mbb",
      dhops: "dhops",
      alcohol: "alcohol",
      purity: "purity",
      na_dhops: "na_dhops",
    }[kind] || kind;
  }

  function syncTapInputs(kind, value) {
    const slider = document.querySelector(`[data-slider="${kind}"]`);
    const number = document.querySelector(`[data-number="${kind}"]`);
    if (slider) slider.value = value;
    if (number) number.value = value;
  }

  function updateRecipeDraftField(target) {
    if (!target?.dataset?.slider && !target?.dataset?.number) return;
    if (!canEditRecipes()) return;
    const kind = target.dataset.slider || target.dataset.number;
    const value = clampRecipeField(target.value || 0, sliderKindToClampKind(kind));
    const draft = state.tapDrafts[state.activeTapNumber];
    if (!draft) return;
    draft[mapField(kind)] = value;
    target.value = value;
    syncTapInputs(kind, value);
  }

  function parseTelemetryPayload(value) {
    try {
      return typeof value === "string" ? JSON.parse(value) : value || null;
    } catch (error) {
      return null;
    }
  }

  function readTelemetryPath(source, path) {
    if (!source || typeof source !== "object" || !path) return undefined;
    return String(path).split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), source);
  }

  function getConsumptionMetrics(device) {
    const latestMessage = state.mqttMessages.find((msg) => msg.direction === "received" && String(msg.device_id) === String(device.id));
    const payload = parseTelemetryPayload(latestMessage?.payload || device.last_payload || null) || {};
    let config = {};
    try {
      config = device.message_config ? JSON.parse(device.message_config) : {};
    } catch (error) {
      config = {};
    }
    const map = config.receiveMap || {};
    const pick = (fallbacks, mapKey) => {
      if (mapKey && map[mapKey]) {
        const mapped = readTelemetryPath(payload, map[mapKey]);
        if (mapped != null) return mapped;
      }
      for (const key of fallbacks) {
        if (payload[key] != null) return payload[key];
      }
      return 0;
    };
    const asInt = (value) => {
      const numeric = Number(value);
      return Number.isFinite(numeric) ? Math.max(0, Math.round(numeric)) : 0;
    };
    const hasTelemetry = Object.keys(payload || {}).length > 0;
    return {
      note: hasTelemetry ? t("liveTelemetry") : t("noTelemetryYet"),
      served: {
        water: asInt(pick(["waterMl", "water_ml"], "waterMl")),
        sparkling: asInt(pick(["carbonatedWaterMl", "carbonated_water_ml", "sparklingWaterMl", "sparkling_water_ml"], "carbonatedWaterMl")),
        tap1: asInt(pick(["tap1Ml", "tap1_ml"], "tap1Ml")),
        tap2: asInt(pick(["tap2Ml", "tap2_ml"], "tap2Ml")),
        tap3: asInt(pick(["tap3Ml", "tap3_ml"], "tap3Ml")),
        tap4: asInt(pick(["tap4Ml", "tap4_ml"], "tap4Ml")),
      },
      remaining: {
        mbb1: asInt(pick(["mbb1Remaining", "mbb1_remaining"], "mbb1Remaining")),
        mbb2: asInt(pick(["mbb2Remaining", "mbb2_remaining"], "mbb2Remaining")),
        mbb3: asInt(pick(["mbb3Remaining", "mbb3_remaining"], "mbb3Remaining")),
        mbb4: asInt(pick(["mbb4Remaining", "mbb4_remaining"], "mbb4Remaining")),
        dhops: asInt(pick(["dHopsRemaining", "d_hops_remaining", "dhopsRemaining", "dhops_remaining"], "dHopsRemaining")),
        alcohol: asInt(pick(["alcoholRemaining", "alcohol_remaining"], "alcoholRemaining")),
      },
    };
  }

  async function clearServiceWorkers() {
    if (!("serviceWorker" in navigator)) return;
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map((registration) => registration.unregister()));
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  }

  async function restoreSession() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    if (token) {
      setSession(token);
      window.history.replaceState({}, document.title, "/");
    }
    if (!state.token) return;
    document.getElementById("loginScreen").style.display = "none";
    document.getElementById("mainApp").style.display = "flex";
    renderShell();
    await loadAll();
  }

  document.addEventListener("DOMContentLoaded", async function () {
    await clearServiceWorkers();
    loginCopy();
    removePublicRequestUi();
    bindEvents();
    await restoreSession();
  });
})();


