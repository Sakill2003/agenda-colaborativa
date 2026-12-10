(() => {
  const AVATAR_COLORS = [
    '#4f46e5', '#0ea5e9', '#10b981', '#f59e0b',
    '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'
  ];

  const CATEGORY_LABELS = {
    reunion: 'Reunión',
    viaje: 'Viaje',
    sala_plena: 'Sala plena',
    gestion_financiera: 'Gestión financiera'
  };

  const STATUS_LABELS = {
    pendiente: 'Pendiente',
    en_progreso: 'En progreso',
    completado: 'Completado'
  };

  const PRIORITY_LABELS = {
    alta: 'Alta',
    media: 'Media',
    baja: 'Baja'
  };

  const MODALITY_LABELS = {
    presencial: 'PRESENCIAL',
    virtual: 'VIRTUAL',
    hibrida: 'HÍBRIDA'
  };

  // --- State ---
  const urlParams = new URLSearchParams(window.location.search);
  const initialRoom = (urlParams.get('room') || 'general').trim().toLowerCase() || 'general';

  const state = {
    mode: 'ws', // 'ws' | 'supabase'
    ws: null,
    supabase: null,
    sbChannel: null,
    clientId: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
    roomId: initialRoom,
    events: [],
    activity: [],
    users: [],
    editingEventId: null,
    previewDateStr: null,
    view: 'month', // 'month' | 'week' | 'list'
    anchorDate: new Date(),
    search: '',
    filterCategory: 'all',
    filterStatus: 'all',
    editingChecklist: [],
    pulsingEventIds: new Set(),
    user: loadProfile()
  };

  function loadProfile() {
    const savedName = localStorage.getItem('agendasync_name');
    const savedColor = localStorage.getItem('agendasync_color');
    const randomColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    return {
      userName: savedName || `Usuario ${randomSuffix}`,
      userColor: savedColor || randomColor
    };
  }

  function saveProfile(userName, userColor) {
    state.user.userName = userName;
    state.user.userColor = userColor;
    localStorage.setItem('agendasync_name', userName);
    localStorage.setItem('agendasync_color', userColor);
  }

  // --- DOM Elements ---
  const els = {
    roomNameDisplay: document.getElementById('roomNameDisplay'),
    roomBtn: document.getElementById('roomBtn'),
    copyLinkBtn: document.getElementById('copyLinkBtn'),
    connectionStatus: document.getElementById('connectionStatus'),
    searchInput: document.getElementById('searchInput'),
    onlineUsersList: document.getElementById('onlineUsersList'),
    onlineCount: document.getElementById('onlineCount'),
    profileBtn: document.getElementById('profileBtn'),
    myAvatar: document.getElementById('myAvatar'),
    myNameLabel: document.getElementById('myNameLabel'),
    toggleActivityBtn: document.getElementById('toggleActivityBtn'),
    closeActivityBtn: document.getElementById('closeActivityBtn'),
    activityPanel: document.getElementById('activityPanel'),
    activityList: document.getElementById('activityList'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIconSun: document.getElementById('themeIconSun'),
    themeIconMoon: document.getElementById('themeIconMoon'),
    importExcelBtn: document.getElementById('importExcelBtn'),
    newEventBtn: document.getElementById('newEventBtn'),
    todayBtn: document.getElementById('todayBtn'),
    prevPeriodBtn: document.getElementById('prevPeriodBtn'),
    nextPeriodBtn: document.getElementById('nextPeriodBtn'),
    periodTitle: document.getElementById('periodTitle'),
    filterCategory: document.getElementById('filterCategory'),
    filterStatus: document.getElementById('filterStatus'),
    viewBtns: document.querySelectorAll('.view-btn'),
    agendaContainer: document.getElementById('agendaContainer'),
    roomProgressBar: document.getElementById('roomProgressBar'),
    financialAlarmBanner: document.getElementById('financialAlarmBanner'),
    dateHolidayWarning: document.getElementById('dateHolidayWarning'),

    // Event modal
    eventModal: document.getElementById('eventModal'),
    eventModalTitle: document.getElementById('eventModalTitle'),
    eventMetaInfo: document.getElementById('eventMetaInfo'),
    concurrentEditorsBanner: document.getElementById('concurrentEditorsBanner'),
    closeEventModal: document.getElementById('closeEventModal'),
    cancelEventBtn: document.getElementById('cancelEventBtn'),
    deleteEventBtn: document.getElementById('deleteEventBtn'),
    eventForm: document.getElementById('eventForm'),
    eventId: document.getElementById('eventId'),
    eventTitle: document.getElementById('eventTitle'),
    eventDate: document.getElementById('eventDate'),
    eventStartTime: document.getElementById('eventStartTime'),
    eventEndTime: document.getElementById('eventEndTime'),
    eventCategory: document.getElementById('eventCategory'),
    eventPriority: document.getElementById('eventPriority'),
    eventStatus: document.getElementById('eventStatus'),
    eventModality: document.getElementById('eventModality'),
    eventAssignees: document.getElementById('eventAssignees'),
    eventDescription: document.getElementById('eventDescription'),
    newChecklistInput: document.getElementById('newChecklistInput'),
    addChecklistBtn: document.getElementById('addChecklistBtn'),
    modalChecklist: document.getElementById('modalChecklist'),

    // Profile modal
    profileModal: document.getElementById('profileModal'),
    closeProfileModal: document.getElementById('closeProfileModal'),
    profileForm: document.getElementById('profileForm'),
    profileNameInput: document.getElementById('profileNameInput'),
    colorPicker: document.getElementById('colorPicker'),

    // Room modal
    roomModal: document.getElementById('roomModal'),
    closeRoomModal: document.getElementById('closeRoomModal'),
    roomForm: document.getElementById('roomForm'),
    roomNameInput: document.getElementById('roomNameInput'),
    roomPrivateCheck: document.getElementById('roomPrivateCheck'),
    roomPassGroup: document.getElementById('roomPassGroup'),
    roomPassInput: document.getElementById('roomPassInput'),
    backToGeneralRoomBtn: document.getElementById('backToGeneralRoomBtn'),
    existingRoomsBox: document.getElementById('existingRoomsBox'),
    existingRoomsList: document.getElementById('existingRoomsList'),

    // Unlock room modal
    unlockRoomModal: document.getElementById('unlockRoomModal'),
    unlockRoomName: document.getElementById('unlockRoomName'),
    unlockRoomForm: document.getElementById('unlockRoomForm'),
    unlockPassInput: document.getElementById('unlockPassInput'),
    unlockError: document.getElementById('unlockError'),
    backToGeneralBtn: document.getElementById('backToGeneralBtn'),

    // Import Excel modal
    importModal: document.getElementById('importModal'),
    closeImportModal: document.getElementById('closeImportModal'),
    cancelImportBtn: document.getElementById('cancelImportBtn'),
    importRoomLabel: document.getElementById('importRoomLabel'),
    excelFileInput: document.getElementById('excelFileInput'),
    importDefaultYear: document.getElementById('importDefaultYear'),
    importPreviewBox: document.getElementById('importPreviewBox'),
    importSummary: document.getElementById('importSummary'),
    importPreviewBody: document.getElementById('importPreviewBody'),
    confirmImportBtn: document.getElementById('confirmImportBtn'),

    // Share modal
    shareModal: document.getElementById('shareModal'),
    closeShareModal: document.getElementById('closeShareModal'),
    shareRoomName: document.getElementById('shareRoomName'),
    shareModalBody: document.getElementById('shareModalBody'),

    // Day preview modal
    dayPreviewModal: document.getElementById('dayPreviewModal'),
    dayPreviewTitle: document.getElementById('dayPreviewTitle'),
    dayPreviewMeta: document.getElementById('dayPreviewMeta'),
    dayPreviewList: document.getElementById('dayPreviewList'),
    closeDayPreviewModal: document.getElementById('closeDayPreviewModal'),
    dayPreviewCloseBtn: document.getElementById('dayPreviewCloseBtn'),
    dayPreviewAddBtn: document.getElementById('dayPreviewAddBtn'),

    toastContainer: document.getElementById('toastContainer')
  };

  // --- Helpers ---
  function toDateStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseDateStr(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function getMonday(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function getInitials(name) {
    return (name || '?')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatRelativeTime(iso) {
    const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diffSec < 10) return 'ahora mismo';
    if (diffSec < 60) return `hace ${diffSec}s`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `hace ${diffMin}m`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `hace ${diffHr}h`;
    return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }

  function formatTime12h(hhmm) {
    if (!hhmm || !hhmm.includes(':')) return hhmm || '';
    const [hStr, mStr] = hhmm.split(':');
    let h = parseInt(hStr, 10);
    const suffix = h >= 12 ? 'p.m.' : 'a.m.';
    h = h % 12;
    if (h === 0) h = 12;
    return `${h}:${mStr} ${suffix}`;
  }

  function formatTimeRange12h(start, end) {
    const s = formatTime12h(start);
    const e = formatTime12h(end);
    if (s && e) return `${s} - ${e}`;
    return s || e || '';
  }

  // --- Festivos de Colombia (Ley 51 de 1983 - Ley Emiliani + Semana Santa) ---
  const holidayCache = new Map();

  function getEasterSunday(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(year, month - 1, day);
  }

  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  function nextMonday(date) {
    const d = new Date(date);
    const day = d.getDay(); // 0=Dom, 1=Lun...
    if (day === 1) return d;
    const offset = day === 0 ? 1 : (8 - day);
    d.setDate(d.getDate() + offset);
    return d;
  }

  function getColombiaHolidays(year) {
    if (holidayCache.has(year)) return holidayCache.get(year);
    const map = new Map();

    const addFixed = (m, d, name) => map.set(toDateStr(new Date(year, m - 1, d)), name);
    const addEmiliani = (m, d, name) => map.set(toDateStr(nextMonday(new Date(year, m - 1, d))), name);

    // Fijos
    addFixed(1, 1, 'Año Nuevo');
    addFixed(5, 1, 'Día del Trabajo');
    addFixed(7, 20, 'Día de la Independencia');
    addFixed(8, 7, 'Batalla de Boyacá');
    addFixed(12, 8, 'Inmaculada Concepción');
    addFixed(12, 25, 'Navidad');

    // Ley Emiliani (trasladados al lunes)
    addEmiliani(1, 6, 'Día de los Reyes Magos');
    addEmiliani(3, 19, 'Día de San José');
    addEmiliani(6, 29, 'San Pedro y San Pablo');
    addEmiliani(8, 15, 'Asunción de la Virgen');
    addEmiliani(10, 12, 'Día de la Raza');
    addEmiliani(11, 1, 'Todos los Santos');
    addEmiliani(11, 11, 'Independencia de Cartagena');

    // Basados en Pascua
    const easter = getEasterSunday(year);
    map.set(toDateStr(addDays(easter, -3)), 'Jueves Santo');
    map.set(toDateStr(addDays(easter, -2)), 'Viernes Santo');
    map.set(toDateStr(addDays(easter, 43)), 'Ascensión del Señor');
    map.set(toDateStr(addDays(easter, 64)), 'Corpus Christi');
    map.set(toDateStr(addDays(easter, 71)), 'Sagrado Corazón de Jesús');

    holidayCache.set(year, map);
    return map;
  }

  function getHolidayName(dateStr) {
    if (!dateStr) return null;
    const year = parseInt(dateStr.slice(0, 4), 10);
    if (!year) return null;
    return getColombiaHolidays(year).get(dateStr) || null;
  }

  function timeToMinutes(hhmm) {
    if (!hhmm || !hhmm.includes(':')) return 0;
    const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
    return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
  }

  function findTimeConflict(dateStr, startTime, endTime, excludeId = null) {
    if (!dateStr || !startTime) return null;
    const s1 = timeToMinutes(startTime);
    const e1Raw = endTime ? timeToMinutes(endTime) : s1 + 30;
    const e1 = Math.max(e1Raw, s1 + 1);

    return state.events.find((ev) => {
      if (excludeId && ev.id === excludeId) return false;
      if (ev.date !== dateStr) return false;
      const s2 = timeToMinutes(ev.startTime || '00:00');
      const e2Raw = ev.endTime ? timeToMinutes(ev.endTime) : s2 + 30;
      const e2 = Math.max(e2Raw, s2 + 1);
      return s1 < e2 && s2 < e1;
    }) || null;
  }

  // --- Alarma de Gestión Financiera (1 mes de antelación) ---
  function getFinancialAlarmInfo(ev) {
    if (!ev || ev.category !== 'gestion_financiera' || ev.status === 'completado' || !ev.date) {
      return null;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const oneMonthAhead = new Date(today);
    oneMonthAhead.setMonth(oneMonthAhead.getMonth() + 1);

    const due = parseDateStr(ev.date);
    due.setHours(0, 0, 0, 0);

    if (due > oneMonthAhead) return null;

    const diffDays = Math.round((due.getTime() - today.getTime()) / 86400000);
    if (diffDays < 0) {
      return { overdue: true, diffDays, label: `Vencido hace ${Math.abs(diffDays)} día(s)` };
    }
    if (diffDays === 0) {
      return { overdue: false, diffDays, label: 'Vence HOY' };
    }
    return { overdue: false, diffDays, label: `Vence en ${diffDays} día(s)` };
  }

  function renderFinancialAlarms() {
    const alarms = state.events
      .map((ev) => ({ ev, alarm: getFinancialAlarmInfo(ev) }))
      .filter((item) => item.alarm !== null)
      .sort((a, b) => a.ev.date.localeCompare(b.ev.date));

    if (alarms.length === 0) {
      els.financialAlarmBanner.style.display = 'none';
      els.financialAlarmBanner.innerHTML = '';
      return;
    }

    els.financialAlarmBanner.style.display = 'flex';
    els.financialAlarmBanner.innerHTML = `
      <span class="alarm-banner-title">🔔 Alarma de Gestión Financiera (1 mes de antelación):</span>
      <div class="alarm-items"></div>
    `;

    const container = els.financialAlarmBanner.querySelector('.alarm-items');
    alarms.forEach(({ ev, alarm }) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `alarm-pill${alarm.overdue ? ' is-overdue' : ''}`;
      btn.textContent = `${ev.title} (${ev.date} · ${alarm.label})`;
      btn.addEventListener('click', () => openEditEventModal(ev.id));
      container.appendChild(btn);
    });
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3500);
  }

  // --- Theme ---
  function initTheme() {
    const saved = localStorage.getItem('agendasync_theme') || 'light';
    applyTheme(saved);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('agendasync_theme', theme);
    els.themeIconSun.style.display = theme === 'dark' ? 'block' : 'none';
    els.themeIconMoon.style.display = theme === 'light' ? 'block' : 'none';
  }

  // --- WebSocket ---
  let reconnectTimer = null;

  function setConnectionStatus(status) {
    els.connectionStatus.classList.remove('status-connecting', 'status-live', 'status-offline');
    const textEl = els.connectionStatus.querySelector('.status-text');
    if (status === 'live') {
      els.connectionStatus.classList.add('status-live');
      textEl.textContent = 'En vivo';
    } else if (status === 'offline') {
      els.connectionStatus.classList.add('status-offline');
      textEl.textContent = 'Reconectando...';
    } else {
      els.connectionStatus.classList.add('status-connecting');
      textEl.textContent = 'Conectando...';
    }
  }

  function connectWS() {
    if (state.ws && (state.ws.readyState === WebSocket.OPEN || state.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    setConnectionStatus('connecting');
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}`);
    state.ws = ws;

    ws.addEventListener('open', () => {
      setConnectionStatus('live');
      wsSend({
        type: 'join',
        roomId: state.roomId,
        userName: state.user.userName,
        userColor: state.user.userColor
      });
    });

    ws.addEventListener('message', (e) => {
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      handleServerMessage(msg);
    });

    ws.addEventListener('close', () => {
      setConnectionStatus('offline');
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connectWS, 2000);
    });
  }

  function wsSend(payload) {
    if (state.mode === 'supabase') {
      sbSend(payload);
      return;
    }
    if (state.ws && state.ws.readyState === WebSocket.OPEN) {
      state.ws.send(JSON.stringify(payload));
    }
  }

  // --- Supabase Realtime Adapter (Vercel + Supabase) ---
  function loadSupabaseSdk() {
    if (window.supabase && window.supabase.createClient) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      script.onload = resolve;
      script.onerror = () => reject(new Error('No se pudo cargar Supabase SDK'));
      document.head.appendChild(script);
    });
  }

  function mapRowToEvent(row) {
    return {
      id: row.id,
      title: row.title,
      description: row.description || '',
      date: row.date,
      startTime: row.start_time || '09:00',
      endTime: row.end_time || '10:00',
      category: row.category || 'reunion',
      priority: row.priority || 'media',
      status: row.status || 'pendiente',
      modality: row.modality || 'presencial',
      assignees: Array.isArray(row.assignees) ? row.assignees : [],
      checklist: Array.isArray(row.checklist) ? row.checklist : [],
      createdBy: row.created_by || 'Colaborador',
      updatedBy: row.updated_by || 'Colaborador',
      updatedAt: row.updated_at || new Date().toISOString(),
      version: row.version || 1
    };
  }

  function mapRowToActivity(row) {
    return {
      id: row.id,
      userName: row.user_name,
      userColor: row.user_color,
      action: row.action,
      targetTitle: row.target_title,
      timestamp: row.timestamp
    };
  }

  async function connectSupabase(supabaseUrl, supabaseAnonKey) {
    state.mode = 'supabase';
    setConnectionStatus('connecting');
    await loadSupabaseSdk();
    state.supabase = window.supabase.createClient(supabaseUrl, supabaseAnonKey);
    await joinSupabaseRoom(state.roomId);
  }

  let pendingUnlockResolve = null;

  async function ensureRoomAccess(roomId) {
    if (!state.supabase || roomId === 'general') return true;
    try {
      const { data, error } = await state.supabase
        .from('agenda_rooms')
        .select('is_private, pass_code')
        .eq('room_id', roomId)
        .maybeSingle();
      if (error || !data || !data.is_private) return true;
      const cached = sessionStorage.getItem(`unlocked_room_${roomId}`);
      if (cached && cached === data.pass_code) return true;

      return await new Promise((resolve) => {
        pendingUnlockResolve = { resolve, expectedPass: data.pass_code, roomId };
        els.unlockRoomName.textContent = roomId;
        els.unlockPassInput.value = '';
        els.unlockError.style.display = 'none';
        els.unlockRoomModal.classList.add('open');
        els.unlockPassInput.focus();
      });
    } catch {
      return true;
    }
  }

  async function joinSupabaseRoom(roomId) {
    state.roomId = roomId;
    els.roomNameDisplay.textContent = roomId;
    setConnectionStatus('connecting');

    const allowed = await ensureRoomAccess(roomId);
    if (!allowed) return;

    if (state.sbChannel) {
      await state.supabase.removeChannel(state.sbChannel);
      state.sbChannel = null;
    }

    const [{ data: eventsData }, { data: activityData }] = await Promise.all([
      state.supabase
        .from('agenda_events')
        .select('*')
        .eq('room_id', roomId)
        .order('date', { ascending: true }),
      state.supabase
        .from('agenda_activity')
        .select('*')
        .eq('room_id', roomId)
        .order('timestamp', { ascending: false })
        .limit(50)
    ]);

    state.events = (eventsData || []).map(mapRowToEvent);
    state.activity = (activityData || []).map(mapRowToActivity);
    renderAll();

    const channel = state.supabase.channel(`agenda:${roomId}`, {
      config: { presence: { key: state.clientId } }
    });

    channel.on('presence', { event: 'sync' }, () => {
      const presenceState = channel.presenceState();
      const users = [];
      for (const entries of Object.values(presenceState)) {
        if (entries && entries.length > 0) {
          users.push(entries[0]);
        }
      }
      state.users = users;
      renderPresence();
      renderAgenda();
      updateConcurrentEditorsBanner();
    });

    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'agenda_events', filter: `room_id=eq.${roomId}` },
      (payload) => {
        if (payload.eventType === 'INSERT') {
          const ev = mapRowToEvent(payload.new);
          if (!state.events.some((e) => e.id === ev.id)) {
            state.events.push(ev);
          }
          if (ev.updatedBy !== state.user.userName) {
            pulseEvent(ev.id);
            showToast(`${ev.updatedBy} creó "${ev.title}"`);
          }
          renderAgenda();
        } else if (payload.eventType === 'UPDATE') {
          const ev = mapRowToEvent(payload.new);
          const idx = state.events.findIndex((e) => e.id === ev.id);
          if (idx !== -1) state.events[idx] = ev;
          else state.events.push(ev);
          if (ev.updatedBy !== state.user.userName) {
            pulseEvent(ev.id);
            showToast(`${ev.updatedBy} actualizó "${ev.title}"`);
            if (els.eventModal.classList.contains('open') && els.eventId.value === ev.id) {
              els.eventMetaInfo.textContent = `Actualizado por ${ev.updatedBy} (${formatRelativeTime(ev.updatedAt)})`;
            }
          }
          renderAgenda();
        } else if (payload.eventType === 'DELETE') {
          const deletedId = payload.old && payload.old.id;
          if (deletedId) {
            state.events = state.events.filter((e) => e.id !== deletedId);
            if (els.eventModal.classList.contains('open') && els.eventId.value === deletedId) {
              closeEventModal();
            }
            renderAgenda();
          }
        }
      }
    );

    channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'agenda_activity', filter: `room_id=eq.${roomId}` },
      (payload) => {
        const act = mapRowToActivity(payload.new);
        if (!state.activity.some((a) => a.id === act.id)) {
          state.activity.unshift(act);
          renderActivity();
        }
      }
    );

    state.sbChannel = channel;
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        setConnectionStatus('live');
        await channel.track({
          clientId: state.clientId,
          userName: state.user.userName,
          userColor: state.user.userColor,
          editingEventId: state.editingEventId
        });
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR') {
        setConnectionStatus('offline');
      }
    });
  }

  async function sbLogActivity(action, targetTitle) {
    await state.supabase.from('agenda_activity').insert({
      room_id: state.roomId,
      user_name: state.user.userName,
      user_color: state.user.userColor,
      action,
      target_title: targetTitle
    });
  }

  async function sbSend(payload) {
    if (!state.supabase) return;

    switch (payload.type) {
      case 'join':
        await joinSupabaseRoom(payload.roomId || state.roomId);
        break;

      case 'update_profile':
      case 'editing_state':
        if (payload.type === 'editing_state') {
          state.editingEventId = payload.eventId || null;
        }
        if (state.sbChannel) {
          await state.sbChannel.track({
            clientId: state.clientId,
            userName: state.user.userName,
            userColor: state.user.userColor,
            editingEventId: state.editingEventId
          });
        }
        break;

      case 'create_event': {
        const ev = payload.event || {};
        const row = {
          room_id: state.roomId,
          title: ev.title || 'Sin título',
          description: ev.description || '',
          date: ev.date,
          start_time: ev.startTime || '09:00',
          end_time: ev.endTime || '10:00',
          category: ev.category || 'reunion',
          priority: ev.priority || 'media',
          status: ev.status || 'pendiente',
          modality: ev.modality || 'presencial',
          assignees: ev.assignees || [],
          checklist: ev.checklist || [],
          created_by: state.user.userName,
          updated_by: state.user.userName,
          updated_at: new Date().toISOString(),
          version: 1
        };
        const { data, error } = await state.supabase
          .from('agenda_events')
          .insert(row)
          .select()
          .single();
        if (!error && data) {
          const created = mapRowToEvent(data);
          if (!state.events.some((e) => e.id === created.id)) {
            state.events.push(created);
            renderAgenda();
          }
          await sbLogActivity('creó', created.title);
        }
        break;
      }

      case 'update_event': {
        const ev = payload.event || {};
        const existing = state.events.find((e) => e.id === ev.id);
        if (!existing) return;
        const patch = {
          updated_by: state.user.userName,
          updated_at: new Date().toISOString(),
          version: (existing.version || 1) + 1
        };
        if (ev.title !== undefined) patch.title = ev.title;
        if (ev.description !== undefined) patch.description = ev.description;
        if (ev.date !== undefined) patch.date = ev.date;
        if (ev.startTime !== undefined) patch.start_time = ev.startTime;
        if (ev.endTime !== undefined) patch.end_time = ev.endTime;
        if (ev.category !== undefined) patch.category = ev.category;
        if (ev.priority !== undefined) patch.priority = ev.priority;
        if (ev.status !== undefined) patch.status = ev.status;
        if (ev.modality !== undefined) patch.modality = ev.modality;
        if (ev.assignees !== undefined) patch.assignees = ev.assignees;
        if (ev.checklist !== undefined) patch.checklist = ev.checklist;

        const { data, error } = await state.supabase
          .from('agenda_events')
          .update(patch)
          .eq('id', ev.id)
          .select()
          .single();
        if (!error && data) {
          const updated = mapRowToEvent(data);
          const idx = state.events.findIndex((e) => e.id === updated.id);
          if (idx !== -1) state.events[idx] = updated;
          renderAgenda();
          let action = 'actualizó';
          if (existing.status !== updated.status && updated.status === 'completado') {
            action = 'completó';
          } else if (existing.date !== updated.date) {
            action = `reprogramó al ${updated.date}`;
          }
          await sbLogActivity(action, updated.title);
        }
        break;
      }

      case 'delete_event': {
        const existing = state.events.find((e) => e.id === payload.eventId);
        const { error } = await state.supabase
          .from('agenda_events')
          .delete()
          .eq('id', payload.eventId);
        if (!error) {
          state.events = state.events.filter((e) => e.id !== payload.eventId);
          renderAgenda();
          if (existing) await sbLogActivity('eliminó', existing.title);
        }
        break;
      }
    }
  }

  function handleServerMessage(msg) {
    switch (msg.type) {
      case 'init':
        state.clientId = msg.clientId;
        state.roomId = msg.roomId;
        state.events = msg.events || [];
        state.activity = msg.activity || [];
        state.users = msg.users || [];
        els.roomNameDisplay.textContent = state.roomId;
        renderAll();
        break;

      case 'presence':
        state.users = msg.users || [];
        renderPresence();
        renderAgenda();
        updateConcurrentEditorsBanner();
        break;

      case 'event_created': {
        if (!state.events.some((ev) => ev.id === msg.event.id)) {
          state.events.push(msg.event);
        }
        if (msg.activity) state.activity.unshift(msg.activity);
        if (msg.actorClientId !== state.clientId) {
          pulseEvent(msg.event.id);
          showToast(`${msg.actorName} creó "${msg.event.title}"`);
        }
        renderAgenda();
        renderActivity();
        break;
      }

      case 'event_updated': {
        const idx = state.events.findIndex((ev) => ev.id === msg.event.id);
        if (idx !== -1) {
          state.events[idx] = msg.event;
        } else {
          state.events.push(msg.event);
        }
        if (msg.activity) state.activity.unshift(msg.activity);
        if (msg.actorClientId !== state.clientId) {
          pulseEvent(msg.event.id);
          showToast(`${msg.actorName} actualizó "${msg.event.title}"`);
          // Si estamos viendo el mismo evento en el modal, actualizar metadata
          if (els.eventModal.classList.contains('open') && els.eventId.value === msg.event.id) {
            els.eventMetaInfo.textContent = `Actualizado por ${msg.event.updatedBy} (${formatRelativeTime(msg.event.updatedAt)})`;
          }
        }
        renderAgenda();
        renderActivity();
        break;
      }

      case 'event_deleted': {
        state.events = state.events.filter((ev) => ev.id !== msg.eventId);
        if (msg.activity) state.activity.unshift(msg.activity);
        if (msg.actorClientId !== state.clientId) {
          showToast(`${msg.actorName} eliminó un evento`);
          if (els.eventModal.classList.contains('open') && els.eventId.value === msg.eventId) {
            closeEventModal();
          }
        }
        renderAgenda();
        renderActivity();
        break;
      }
    }
  }

  function pulseEvent(eventId) {
    state.pulsingEventIds.add(eventId);
    setTimeout(() => {
      state.pulsingEventIds.delete(eventId);
    }, 1800);
  }

  // --- Filtering ---
  function getFilteredEvents() {
    const q = state.search.trim().toLowerCase();
    return state.events
      .filter((ev) => {
        if (getHolidayName(ev.date)) return false;
        if (state.filterCategory !== 'all' && ev.category !== state.filterCategory) return false;
        if (state.filterStatus !== 'all' && ev.status !== state.filterStatus) return false;
        if (q) {
          const haystack = [
            ev.title,
            ev.description,
            ...(ev.assignees || [])
          ].join(' ').toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (a.startTime || '').localeCompare(b.startTime || '');
      });
  }

  // --- Rendering ---
  function renderAll() {
    els.importExcelBtn.style.display = state.roomId === 'general' ? 'none' : 'inline-flex';
    renderProfileUI();
    renderPresence();
    renderAgenda();
    renderActivity();
  }

  function renderProfileUI() {
    els.myAvatar.textContent = getInitials(state.user.userName);
    els.myAvatar.style.background = state.user.userColor;
    els.myNameLabel.textContent = state.user.userName;
  }

  function renderPresence() {
    els.onlineUsersList.innerHTML = '';
    const maxShow = 6;
    state.users.slice(0, maxShow).forEach((u) => {
      const badge = document.createElement('span');
      badge.className = 'avatar-badge';
      badge.style.background = u.userColor;
      badge.textContent = getInitials(u.userName);
      badge.title = u.clientId === state.clientId ? `${u.userName} (Tú)` : u.userName;
      els.onlineUsersList.appendChild(badge);
    });
    const count = state.users.length;
    els.onlineCount.textContent = count === 1 ? '1 en línea' : `${count} en línea`;
  }

  function renderActivity() {
    els.activityList.innerHTML = '';
    if (state.activity.length === 0) {
      els.activityList.innerHTML = '<li class="activity-subtitle">Sin actividad reciente.</li>';
      return;
    }
    state.activity.slice(0, 40).forEach((item) => {
      const li = document.createElement('li');
      li.className = 'activity-item';
      li.innerHTML = `
        <span class="avatar-badge" style="background:${escapeHtml(item.userColor)}">${escapeHtml(getInitials(item.userName))}</span>
        <div>
          <div><strong>${escapeHtml(item.userName)}</strong> ${escapeHtml(item.action)} <em>"${escapeHtml(item.targetTitle)}"</em></div>
          <div class="activity-time">${formatRelativeTime(item.timestamp)}</div>
        </div>
      `;
      els.activityList.appendChild(li);
    });
  }

  function renderProgressBar() {
    if (state.roomId === 'general') {
      els.roomProgressBar.style.display = 'none';
      els.roomProgressBar.innerHTML = '';
      return;
    }
    const validEvents = state.events.filter((ev) => !getHolidayName(ev.date));
    if (validEvents.length === 0) {
      els.roomProgressBar.style.display = 'none';
      els.roomProgressBar.innerHTML = '';
      return;
    }
    const done = validEvents.filter((ev) => ev.status === 'completado').length;
    const pending = validEvents.length - done;
    const pct = Math.round((done / validEvents.length) * 100);

    els.roomProgressBar.style.display = 'flex';
    els.roomProgressBar.innerHTML = `
      <div class="progress-left">
        <strong>Progreso (${escapeHtml(state.roomId)}):</strong>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        <span>${pct}% (${done}/${validEvents.length})</span>
      </div>
      <div class="progress-actions">
        <button type="button" class="progress-chip${state.filterStatus === 'all' ? ' active' : ''}" data-pstatus="all">Todas (${validEvents.length})</button>
        <button type="button" class="progress-chip${state.filterStatus === 'completado' ? ' active' : ''}" data-pstatus="completado">✅ Hechas (${done})</button>
        <button type="button" class="progress-chip${state.filterStatus === 'pendiente' ? ' active' : ''}" data-pstatus="pendiente">⏳ Faltan (${pending})</button>
      </div>
    `;

    els.roomProgressBar.querySelectorAll('.progress-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filterStatus = btn.dataset.pstatus;
        els.filterStatus.value = state.filterStatus;
        renderAgenda();
      });
    });
  }

  function renderAgenda() {
    renderProgressBar();
    renderFinancialAlarms();
    const filtered = getFilteredEvents();
    if (state.view === 'week') {
      renderWeekView(filtered);
    } else if (state.view === 'month') {
      renderMonthView(filtered);
    } else {
      renderListView(filtered);
    }
    if (els.dayPreviewModal.classList.contains('open') && state.previewDateStr) {
      renderDayPreviewList();
    }
  }

  function renderWeekView(events) {
    const monday = getMonday(state.anchorDate);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const fmtMonth = { day: 'numeric', month: 'short' };
    els.periodTitle.textContent = `${monday.toLocaleDateString('es-ES', fmtMonth)} – ${sunday.toLocaleDateString('es-ES', { ...fmtMonth, year: 'numeric' })}`;

    const todayStr = toDateStr(new Date());
    const grid = document.createElement('div');
    grid.className = 'week-grid';

    for (let i = 0; i < 7; i++) {
      const dayDate = new Date(monday);
      dayDate.setDate(monday.getDate() + i);
      const dateStr = toDateStr(dayDate);
      const holidayName = getHolidayName(dateStr);

      const col = document.createElement('div');
      col.className = 'day-column'
        + (dateStr === todayStr ? ' is-today' : '')
        + (holidayName ? ' is-holiday' : '');
      col.dataset.date = dateStr;

      // Drag and drop target
      col.addEventListener('dragover', (e) => {
        if (holidayName) return;
        e.preventDefault();
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (holidayName) {
          showToast(`Día festivo (${holidayName}): bloqueado para agendar`);
          return;
        }
        const eventId = e.dataTransfer.getData('text/plain');
        const ev = state.events.find((item) => item.id === eventId);
        if (ev && ev.date !== dateStr) {
          if (state.roomId === 'general') {
            const conflict = findTimeConflict(dateStr, ev.startTime, ev.endTime, ev.id);
            if (conflict) {
              showToast(`Conflicto de horario con "${conflict.title}" (${formatTimeRange12h(conflict.startTime, conflict.endTime)})`);
              return;
            }
          }
          wsSend({ type: 'update_event', event: { id: ev.id, date: dateStr } });
        }
      });

      const dayName = dayDate.toLocaleDateString('es-ES', { weekday: 'short' });
      const header = document.createElement('div');
      header.className = 'day-header';
      header.innerHTML = `
        <div>
          <div class="day-name">${dayName}</div>
          <div class="day-number">${dayDate.getDate()}</div>
          ${holidayName ? `<div class="holiday-badge" title="${escapeHtml(holidayName)}">Festivo: ${escapeHtml(holidayName)}</div>` : ''}
        </div>
        ${holidayName ? '' : '<button class="day-add-btn" title="Agregar evento este día">+</button>'}
      `;
      const addBtn = header.querySelector('.day-add-btn');
      if (addBtn) addBtn.addEventListener('click', () => openNewEventModal(dateStr));
      col.appendChild(header);

      const list = document.createElement('div');
      list.className = 'day-events';
      const dayEvents = events.filter((ev) => ev.date === dateStr);
      dayEvents.forEach((ev) => list.appendChild(createEventCard(ev)));
      col.appendChild(list);

      grid.appendChild(col);
    }

    els.agendaContainer.innerHTML = '';
    els.agendaContainer.appendChild(grid);
  }

  function createEventCard(ev) {
    const card = document.createElement('div');
    const isCompleted = ev.status === 'completado';
    const isPulsing = state.pulsingEventIds.has(ev.id);
    const isHolidayEvent = Boolean(getHolidayName(ev.date));
    card.className = `event-card${isCompleted ? ' is-completed' : ''}${isPulsing ? ' remote-pulse' : ''}`;
    card.dataset.category = ev.category || 'reunion';
    card.draggable = !isHolidayEvent;

    card.addEventListener('dragstart', (e) => {
      if (isHolidayEvent) {
        e.preventDefault();
        return;
      }
      card.classList.add('dragging');
      e.dataTransfer.setData('text/plain', ev.id);
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
    card.addEventListener('click', () => openEditEventModal(ev.id));

    const totalChecklist = (ev.checklist || []).length;
    const doneChecklist = (ev.checklist || []).filter((c) => c.done).length;

    const editors = state.users.filter((u) => u.clientId !== state.clientId && u.editingEventId === ev.id);

    const modalityKey = ev.modality || 'presencial';
    const modalityLabel = MODALITY_LABELS[modalityKey] || String(modalityKey).toUpperCase();
    const priorityKey = ev.priority || 'media';
    const priorityLabel = (PRIORITY_LABELS[priorityKey] || priorityKey).toUpperCase();

    const timeText = state.roomId === 'general'
      ? (formatTimeRange12h(ev.startTime, ev.endTime) || 'Sin horario fijo')
      : 'Actividad';

    card.innerHTML = `
      <div class="event-top">
        <span class="event-time">${escapeHtml(timeText)}</span>
        <span class="priority-pill priority-pill-${escapeHtml(priorityKey)}">${escapeHtml(priorityLabel)}</span>
      </div>
      <div class="event-title">${escapeHtml(ev.title)}</div>
      <div class="event-divider"></div>
      <div class="event-bottom">
        <span class="modality-pill">${escapeHtml(modalityLabel)}</span>
        <div class="event-bottom-right">
          ${totalChecklist > 0 ? `<span class="badge">☑ ${doneChecklist}/${totalChecklist}</span>` : ''}
          <button class="status-toggle ${ev.status === 'completado' ? 'done' : ev.status === 'en_progreso' ? 'in-progress' : ''}" title="Cambiar estado">
            ${ev.status === 'completado' ? '✓' : ev.status === 'en_progreso' ? '•' : ''}
          </button>
        </div>
      </div>
      ${(ev.assignees && ev.assignees.length)
        ? `<div class="assignees-chips">${ev.assignees.map((a) => `<span class="assignee-chip">${escapeHtml(a)}</span>`).join('')}</div>`
        : ''}
      ${(() => {
        const alarm = getFinancialAlarmInfo(ev);
        return alarm ? `<div class="card-alarm-badge">🔔 ${escapeHtml(alarm.label)}</div>` : '';
      })()}
      ${editors.map((ed) => `<div class="editing-indicator" style="background:${escapeHtml(ed.userColor)}">✎ ${escapeHtml(ed.userName)} editando...</div>`).join('')}
    `;

    card.querySelector('.status-toggle').addEventListener('click', (e) => {
      e.stopPropagation();
      if (isHolidayEvent) {
        showToast('Día festivo: bloqueado para editar');
        return;
      }
      const nextStatus = ev.status === 'pendiente'
        ? 'en_progreso'
        : ev.status === 'en_progreso'
          ? 'completado'
          : 'pendiente';
      wsSend({ type: 'update_event', event: { id: ev.id, status: nextStatus } });
    });

    return card;
  }

  function renderMonthView(events) {
    const year = state.anchorDate.getFullYear();
    const month = state.anchorDate.getMonth();
    els.periodTitle.textContent = state.anchorDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

    const firstDayOfMonth = new Date(year, month, 1);
    const startGrid = getMonday(firstDayOfMonth);
    const todayStr = toDateStr(new Date());

    const grid = document.createElement('div');
    grid.className = 'month-grid';

    ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].forEach((wd) => {
      const h = document.createElement('div');
      h.className = 'month-weekday';
      h.textContent = wd;
      grid.appendChild(h);
    });

    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(startGrid);
      cellDate.setDate(startGrid.getDate() + i);
      const dateStr = toDateStr(cellDate);
      const holidayName = getHolidayName(dateStr);

      const cell = document.createElement('div');
      cell.className = 'month-cell'
        + (cellDate.getMonth() !== month ? ' other-month' : '')
        + (dateStr === todayStr ? ' is-today' : '')
        + (holidayName ? ' is-holiday' : '');

      cell.addEventListener('click', () => {
        if (holidayName) {
          showToast(`Festivo en Colombia (${holidayName}): día bloqueado para agendar`);
          return;
        }
        openDayPreviewModal(dateStr);
      });

      const num = document.createElement('div');
      num.className = 'month-day-num';
      num.textContent = cellDate.getDate();
      cell.appendChild(num);

      if (holidayName) {
        const hBadge = document.createElement('div');
        hBadge.className = 'holiday-badge';
        hBadge.title = `Festivo: ${holidayName} (bloqueado)`;
        hBadge.textContent = holidayName;
        cell.appendChild(hBadge);
      }

      const dayEvents = events.filter((ev) => ev.date === dateStr);
      dayEvents.slice(0, 3).forEach((ev) => {
        const pill = document.createElement('div');
        const isDone = ev.status === 'completado';
        pill.className = 'month-pill' + (isDone ? ' is-done' : '');
        pill.dataset.category = ev.category;
        const timePrefix = (state.roomId === 'general' && ev.startTime) ? `${ev.startTime} ` : '';
        pill.textContent = `${isDone ? '✓ ' : ''}${timePrefix}${ev.title}`;
        pill.addEventListener('click', (e) => {
          e.stopPropagation();
          openEditEventModal(ev.id);
        });
        cell.appendChild(pill);
      });

      if (dayEvents.length > 3) {
        const more = document.createElement('div');
        more.className = 'activity-subtitle';
        more.textContent = `+${dayEvents.length - 3} más`;
        cell.appendChild(more);
      }

      grid.appendChild(cell);
    }

    els.agendaContainer.innerHTML = '';
    els.agendaContainer.appendChild(grid);
  }

  function renderListView(events) {
    els.periodTitle.textContent = 'Lista completa de agenda';
    const wrapper = document.createElement('div');
    wrapper.className = 'list-view';

    if (events.length === 0) {
      wrapper.innerHTML = '<div class="list-empty">No hay eventos que coincidan con los filtros actuales.</div>';
      els.agendaContainer.innerHTML = '';
      els.agendaContainer.appendChild(wrapper);
      return;
    }

    const grouped = new Map();
    events.forEach((ev) => {
      if (!grouped.has(ev.date)) grouped.set(ev.date, []);
      grouped.get(ev.date).push(ev);
    });

    for (const [dateStr, dayEvents] of grouped.entries()) {
      const group = document.createElement('div');
      group.className = 'list-day-group';

      const d = parseDateStr(dateStr);
      const label = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const header = document.createElement('div');
      header.className = 'list-day-header';
      header.innerHTML = `<span>${label}</span><span>${dayEvents.length} evento(s)</span>`;
      group.appendChild(header);

      dayEvents.forEach((ev) => {
        const row = document.createElement('div');
        row.className = 'list-row';
        row.addEventListener('click', () => openEditEventModal(ev.id));
        row.innerHTML = `
          <div class="list-row-left">
            <button type="button" class="status-toggle ${ev.status === 'completado' ? 'done' : ev.status === 'en_progreso' ? 'in-progress' : ''}" title="Marcar como hecha o pendiente">
              ${ev.status === 'completado' ? '✓' : ev.status === 'en_progreso' ? '•' : ''}
            </button>
            ${(state.roomId === 'general' && ev.startTime) ? `<span class="badge">${escapeHtml(ev.startTime)}</span>` : ''}
            <div>
              <strong style="${ev.status === 'completado' ? 'text-decoration:line-through;opacity:0.65' : ''}">${escapeHtml(ev.title)}</strong>
              <div class="activity-subtitle">${escapeHtml(CATEGORY_LABELS[ev.category] || ev.category)} · ${escapeHtml(STATUS_LABELS[ev.status] || ev.status)}</div>
            </div>
          </div>
          <div class="event-meta">
            ${(ev.assignees || []).map((a) => `<span class="assignee-chip">${escapeHtml(a)}</span>`).join('')}
            <span class="badge badge-${escapeHtml(ev.priority)}">${escapeHtml(PRIORITY_LABELS[ev.priority] || ev.priority)}</span>
          </div>
        `;
        row.querySelector('.status-toggle').addEventListener('click', (e) => {
          e.stopPropagation();
          const nextStatus = ev.status === 'completado' ? 'pendiente' : 'completado';
          wsSend({ type: 'update_event', event: { id: ev.id, status: nextStatus } });
        });
        group.appendChild(row);
      });

      wrapper.appendChild(group);
    }

    els.agendaContainer.innerHTML = '';
    els.agendaContainer.appendChild(wrapper);
  }

  // --- Day Preview Modal ---
  function openDayPreviewModal(dateStr) {
    state.previewDateStr = dateStr;
    const d = parseDateStr(dateStr);
    els.dayPreviewTitle.textContent = d.toLocaleDateString('es-ES', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    renderDayPreviewList();
    els.dayPreviewModal.classList.add('open');
  }

  function renderDayPreviewList() {
    const dateStr = state.previewDateStr;
    if (!dateStr) return;
    const dayEvents = getFilteredEvents().filter((ev) => ev.date === dateStr);
    const doneCount = dayEvents.filter((ev) => ev.status === 'completado').length;
    els.dayPreviewMeta.textContent = dayEvents.length
      ? `${dayEvents.length} actividad(es) · ${doneCount} hecha(s) · ${dayEvents.length - doneCount} pendiente(s)`
      : 'No hay actividades programadas para este día';

    els.dayPreviewList.innerHTML = '';
    if (dayEvents.length === 0) {
      els.dayPreviewList.innerHTML = '<li class="activity-subtitle">Haz clic en "+ Añadir actividad" para crear una en esta fecha.</li>';
      return;
    }

    dayEvents.forEach((ev) => {
      const isDone = ev.status === 'completado';
      const li = document.createElement('li');
      li.className = `day-preview-item${isDone ? ' is-done' : ''}`;
      const timePart = (state.roomId === 'general' && ev.startTime)
        ? `${formatTimeRange12h(ev.startTime, ev.endTime)} · `
        : '';
      const areaPart = (ev.assignees && ev.assignees.length)
        ? ` · ${ev.assignees.join(', ')}`
        : '';

      li.innerHTML = `
        <div class="day-preview-left">
          <button type="button" class="status-toggle ${isDone ? 'done' : ''}" title="Marcar como hecha o pendiente">
            ${isDone ? '✓' : ''}
          </button>
          <div style="min-width:0;flex:1">
            <div class="day-preview-title">${escapeHtml(ev.title)}</div>
            <div class="day-preview-sub">${escapeHtml(timePart)}${escapeHtml(CATEGORY_LABELS[ev.category] || ev.category)}${escapeHtml(areaPart)}</div>
          </div>
        </div>
        <button type="button" class="btn-secondary" style="padding:4px 10px;font-size:11.5px;">Editar</button>
      `;

      li.querySelector('.status-toggle').addEventListener('click', (e) => {
        e.stopPropagation();
        const nextStatus = isDone ? 'pendiente' : 'completado';
        wsSend({ type: 'update_event', event: { id: ev.id, status: nextStatus } });
      });

      li.querySelector('.btn-secondary').addEventListener('click', () => {
        openEditEventModal(ev.id);
      });

      els.dayPreviewList.appendChild(li);
    });
  }

  els.closeDayPreviewModal.addEventListener('click', () => els.dayPreviewModal.classList.remove('open'));
  els.dayPreviewCloseBtn.addEventListener('click', () => els.dayPreviewModal.classList.remove('open'));
  els.dayPreviewAddBtn.addEventListener('click', () => {
    if (state.previewDateStr) openNewEventModal(state.previewDateStr);
  });

  // --- Event Modal ---
  function updateDateHolidayWarning(dateStr) {
    const holidayName = getHolidayName(dateStr);
    if (holidayName) {
      els.dateHolidayWarning.textContent = `🚫 ${dateStr} es festivo en Colombia (${holidayName}) y está bloqueado para agendar.`;
      els.dateHolidayWarning.style.display = 'block';
    } else {
      els.dateHolidayWarning.style.display = 'none';
      els.dateHolidayWarning.textContent = '';
    }
    return holidayName;
  }

  function syncModalTimeVisibility() {
    const showTimes = state.roomId === 'general';
    els.eventStartTime.closest('.form-group').style.display = showTimes ? 'flex' : 'none';
    els.eventEndTime.closest('.form-group').style.display = showTimes ? 'flex' : 'none';
  }

  function openNewEventModal(dateStr = toDateStr(new Date())) {
    const holidayName = getHolidayName(dateStr);
    if (holidayName) {
      showToast(`Festivo en Colombia (${holidayName}): día bloqueado para agendar`);
    }
    syncModalTimeVisibility();
    els.eventModalTitle.textContent = state.roomId === 'general' ? 'Nuevo evento' : 'Nueva actividad';
    els.eventMetaInfo.textContent = 'Se sincronizará al instante con todos los colaboradores';
    els.eventId.value = '';
    els.eventTitle.value = '';
    els.eventDate.value = dateStr;
    els.eventStartTime.value = state.roomId === 'general' ? '09:00' : '';
    els.eventEndTime.value = state.roomId === 'general' ? '10:00' : '';
    refreshModalDateTimeWarning();
    els.eventCategory.value = 'reunion';
    els.eventPriority.value = 'media';
    els.eventStatus.value = 'pendiente';
    els.eventModality.value = 'presencial';
    els.eventAssignees.value = '';
    els.eventDescription.value = '';
    state.editingChecklist = [];
    renderModalChecklist();
    els.deleteEventBtn.style.display = 'none';
    els.concurrentEditorsBanner.style.display = 'none';

    els.eventModal.classList.add('open');
    els.eventTitle.focus();
  }

  function openEditEventModal(eventId) {
    const ev = state.events.find((item) => item.id === eventId);
    if (!ev) return;

    const holidayName = getHolidayName(ev.date);
    if (holidayName) {
      showToast(`Festivo en Colombia (${holidayName}): día bloqueado para editar`);
      return;
    }

    syncModalTimeVisibility();
    els.eventModalTitle.textContent = state.roomId === 'general' ? 'Editar evento' : 'Editar actividad';
    els.eventMetaInfo.textContent = `Última edición por ${ev.updatedBy || 'Sistema'} (${formatRelativeTime(ev.updatedAt)})`;
    els.eventId.value = ev.id;
    els.eventTitle.value = ev.title || '';
    els.eventDate.value = ev.date || toDateStr(new Date());
    updateDateHolidayWarning(els.eventDate.value);
    els.eventStartTime.value = ev.startTime || '';
    els.eventEndTime.value = ev.endTime || '';
    els.eventCategory.value = ev.category || 'reunion';
    els.eventPriority.value = ev.priority || 'media';
    els.eventStatus.value = ev.status || 'pendiente';
    els.eventModality.value = ev.modality || 'presencial';
    els.eventAssignees.value = (ev.assignees || []).join(', ');
    els.eventDescription.value = ev.description || '';
    state.editingChecklist = (ev.checklist || []).map((c) => ({ ...c }));
    renderModalChecklist();
    els.deleteEventBtn.style.display = 'inline-flex';

    wsSend({ type: 'editing_state', eventId: ev.id });
    updateConcurrentEditorsBanner();

    els.eventModal.classList.add('open');
  }

  function closeEventModal() {
    els.eventModal.classList.remove('open');
    wsSend({ type: 'editing_state', eventId: null });
  }

  function updateConcurrentEditorsBanner() {
    const currentId = els.eventId.value;
    if (!currentId || !els.eventModal.classList.contains('open')) {
      els.concurrentEditorsBanner.style.display = 'none';
      return;
    }
    const others = state.users.filter((u) => u.clientId !== state.clientId && u.editingEventId === currentId);
    if (others.length > 0) {
      const names = others.map((u) => u.userName).join(', ');
      els.concurrentEditorsBanner.textContent = `👀 ${names} también está editando este evento ahora mismo.`;
      els.concurrentEditorsBanner.style.display = 'block';
    } else {
      els.concurrentEditorsBanner.style.display = 'none';
    }
  }

  function renderModalChecklist() {
    els.modalChecklist.innerHTML = '';
    state.editingChecklist.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = `checklist-item${item.done ? ' done' : ''}`;
      li.innerHTML = `
        <label>
          <input type="checkbox" ${item.done ? 'checked' : ''} />
          <span>${escapeHtml(item.text)}</span>
        </label>
        <button type="button" class="checklist-remove" title="Quitar">✕</button>
      `;
      li.querySelector('input').addEventListener('change', (e) => {
        state.editingChecklist[idx].done = e.target.checked;
        renderModalChecklist();
      });
      li.querySelector('.checklist-remove').addEventListener('click', () => {
        state.editingChecklist.splice(idx, 1);
        renderModalChecklist();
      });
      els.modalChecklist.appendChild(li);
    });
  }

  function addChecklistItem() {
    const text = els.newChecklistInput.value.trim();
    if (!text) return;
    state.editingChecklist.push({
      id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      text,
      done: false
    });
    els.newChecklistInput.value = '';
    renderModalChecklist();
  }

  // --- Profile Modal ---
  function openProfileModal() {
    els.profileNameInput.value = state.user.userName;
    renderColorPicker(state.user.userColor);
    els.profileModal.classList.add('open');
  }

  function renderColorPicker(selectedColor) {
    els.colorPicker.innerHTML = '';
    AVATAR_COLORS.forEach((color) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-swatch${color === selectedColor ? ' selected' : ''}`;
      btn.style.background = color;
      btn.addEventListener('click', () => renderColorPicker(color));
      btn.dataset.color = color;
      els.colorPicker.appendChild(btn);
    });
  }

  // --- Event Listeners ---
  els.newEventBtn.addEventListener('click', () => openNewEventModal());
  els.closeEventModal.addEventListener('click', closeEventModal);
  els.cancelEventBtn.addEventListener('click', closeEventModal);

  els.addChecklistBtn.addEventListener('click', addChecklistItem);
  els.newChecklistInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addChecklistItem();
    }
  });

  function refreshModalDateTimeWarning() {
    const dateVal = els.eventDate.value;
    const holidayName = updateDateHolidayWarning(dateVal);
    if (holidayName) return true;

    if (state.roomId !== 'general') return false;

    const startVal = els.eventStartTime.value;
    const endVal = els.eventEndTime.value;
    if (startVal && endVal && timeToMinutes(endVal) <= timeToMinutes(startVal)) {
      els.dateHolidayWarning.textContent = '⚠️ La hora de fin debe ser posterior a la hora de inicio.';
      els.dateHolidayWarning.style.display = 'block';
      return true;
    }

    const conflict = findTimeConflict(dateVal, startVal, endVal, els.eventId.value || null);
    if (conflict) {
      els.dateHolidayWarning.textContent = `⚠️ Ya existe otro evento en ese horario: "${conflict.title}" (${formatTimeRange12h(conflict.startTime, conflict.endTime)}).`;
      els.dateHolidayWarning.style.display = 'block';
      return true;
    }

    return false;
  }

  els.eventDate.addEventListener('input', refreshModalDateTimeWarning);
  els.eventStartTime.addEventListener('input', refreshModalDateTimeWarning);
  els.eventEndTime.addEventListener('input', refreshModalDateTimeWarning);

  els.eventForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (refreshModalDateTimeWarning()) {
      showToast(els.dateHolidayWarning.textContent || 'Revisa la fecha u horario.');
      return;
    }
    const id = els.eventId.value;
    const assignees = els.eventAssignees.value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      title: els.eventTitle.value.trim(),
      date: els.eventDate.value,
      startTime: state.roomId === 'general' ? els.eventStartTime.value : '',
      endTime: state.roomId === 'general' ? els.eventEndTime.value : '',
      category: els.eventCategory.value,
      priority: els.eventPriority.value,
      status: els.eventStatus.value,
      modality: els.eventModality.value,
      assignees,
      description: els.eventDescription.value.trim(),
      checklist: state.editingChecklist
    };

    if (id) {
      wsSend({ type: 'update_event', event: { id, ...payload } });
    } else {
      wsSend({ type: 'create_event', event: payload });
    }
    closeEventModal();
  });

  els.deleteEventBtn.addEventListener('click', () => {
    const id = els.eventId.value;
    if (!id) return;
    wsSend({ type: 'delete_event', eventId: id });
    closeEventModal();
  });

  // Profile
  els.profileBtn.addEventListener('click', openProfileModal);
  els.closeProfileModal.addEventListener('click', () => els.profileModal.classList.remove('open'));
  els.profileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.profileNameInput.value.trim();
    const selectedSwatch = els.colorPicker.querySelector('.color-swatch.selected');
    const color = selectedSwatch ? selectedSwatch.dataset.color : state.user.userColor;
    if (name) {
      saveProfile(name, color);
      renderProfileUI();
      wsSend({ type: 'update_profile', userName: name, userColor: color });
      els.profileModal.classList.remove('open');
      showToast('Perfil actualizado');
    }
  });

  // Room
  async function loadExistingRooms() {
    const rooms = [{ room_id: 'general', is_private: false }];
    if (state.mode === 'supabase' && state.supabase) {
      try {
        const { data } = await state.supabase
          .from('agenda_rooms')
          .select('room_id, is_private')
          .order('created_at', { ascending: false });
        if (Array.isArray(data)) {
          data.forEach((r) => {
            if (r.room_id && !rooms.some((x) => x.room_id === r.room_id)) {
              rooms.push(r);
            }
          });
        }
      } catch {
        // ignore
      }
    }
    if (state.roomId && !rooms.some((x) => x.room_id === state.roomId)) {
      rooms.push({ room_id: state.roomId, is_private: false });
    }

    els.existingRoomsBox.style.display = 'flex';
    els.existingRoomsList.innerHTML = '';
    rooms.forEach((r) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `room-chip${r.room_id === state.roomId ? ' active' : ''}`;
      btn.textContent = `${r.is_private ? '🔒 ' : '🌐 '}${r.room_id}`;
      btn.addEventListener('click', () => {
        const url = new URL(window.location.href);
        url.searchParams.set('room', r.room_id);
        window.history.replaceState({}, '', url);
        els.roomModal.classList.remove('open');
        wsSend({
          type: 'join',
          roomId: r.room_id,
          userName: state.user.userName,
          userColor: state.user.userColor
        });
      });
      els.existingRoomsList.appendChild(btn);
    });
  }

  els.roomBtn.addEventListener('click', () => {
    els.roomNameInput.value = '';
    els.roomPrivateCheck.checked = true;
    els.roomPassGroup.style.display = 'flex';
    els.roomPassInput.value = '';
    els.roomModal.classList.add('open');
    loadExistingRooms();
    els.roomNameInput.focus();
  });
  els.roomPrivateCheck.addEventListener('change', () => {
    els.roomPassGroup.style.display = els.roomPrivateCheck.checked ? 'flex' : 'none';
  });
  els.closeRoomModal.addEventListener('click', () => els.roomModal.classList.remove('open'));

  els.backToGeneralRoomBtn.addEventListener('click', () => {
    const url = new URL(window.location.href);
    url.searchParams.set('room', 'general');
    window.history.replaceState({}, '', url);
    els.roomModal.classList.remove('open');
    wsSend({ type: 'join', roomId: 'general', userName: state.user.userName, userColor: state.user.userColor });
    showToast('Volviste a la sala "general"');
  });

  els.roomForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nextRoom = els.roomNameInput.value.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!nextRoom) return;
    const isPrivate = els.roomPrivateCheck.checked;
    const passCode = els.roomPassInput.value.trim();

    if (isPrivate && !passCode) {
      showToast('Escribe una clave de acceso para la sala privada');
      els.roomPassInput.focus();
      return;
    }

    if (state.mode === 'supabase' && state.supabase) {
      const { error } = await state.supabase.from('agenda_rooms').upsert({
        room_id: nextRoom,
        is_private: isPrivate,
        pass_code: isPrivate ? passCode : ''
      });
      if (error) {
        showToast('⚠️ Error guardando clave (verifica la tabla agenda_rooms en Supabase)');
        return;
      }
      if (isPrivate) {
        sessionStorage.setItem(`unlocked_room_${nextRoom}`, passCode);
      }
    }

    state.roomId = nextRoom;
    const url = new URL(window.location.href);
    url.searchParams.set('room', nextRoom);
    window.history.replaceState({}, '', url);
    els.roomModal.classList.remove('open');
    wsSend({
      type: 'join',
      roomId: nextRoom,
      userName: state.user.userName,
      userColor: state.user.userColor
    });
    showToast(`Entraste a la sala "${nextRoom}"`);
  });

  // Unlock Private Room
  els.unlockRoomForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!pendingUnlockResolve) return;
    const typed = els.unlockPassInput.value.trim();
    if (typed === pendingUnlockResolve.expectedPass) {
      sessionStorage.setItem(`unlocked_room_${pendingUnlockResolve.roomId}`, typed);
      els.unlockRoomModal.classList.remove('open');
      const { resolve } = pendingUnlockResolve;
      pendingUnlockResolve = null;
      resolve(true);
    } else {
      els.unlockError.style.display = 'block';
    }
  });

  els.backToGeneralBtn.addEventListener('click', () => {
    els.unlockRoomModal.classList.remove('open');
    if (pendingUnlockResolve) {
      const { resolve } = pendingUnlockResolve;
      pendingUnlockResolve = null;
      resolve(false);
    }
    const url = new URL(window.location.href);
    url.searchParams.set('room', 'general');
    window.history.replaceState({}, '', url);
    joinSupabaseRoom('general');
  });

  // --- Importar Excel / CSV ---
  let parsedImportRows = [];

  function loadXlsxSdk() {
    if (window.XLSX) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      s.onload = resolve;
      s.onerror = () => reject(new Error('No se pudo cargar el lector de Excel'));
      document.head.appendChild(s);
    });
  }

  function normHeader(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  const SPANISH_MONTHS = {
    enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6,
    julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12
  };

  function parseExcelDate(val, defaultYear = 2026) {
    if (val === null || val === undefined || val === '') return null;
    if (typeof val === 'number' && window.XLSX && window.XLSX.SSF) {
      const d = window.XLSX.SSF.parse_date_code(val);
      if (d && d.y && d.m && d.d) {
        return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
      }
    }
    if (val instanceof Date && !isNaN(val.getTime())) {
      return toDateStr(val);
    }
    const s = String(val).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
    if (dmy) {
      const day = dmy[1].padStart(2, '0');
      const mon = dmy[2].padStart(2, '0');
      const yr = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
      return `${yr}-${mon}-${day}`;
    }

    // Fechas en texto español: ej. "Martes 1 de diciembre", "Jueves 3 de diciembre de 2026"
    const norm = normHeader(s).replace(/\s+/g, ' ');
    const esMatch = norm.match(/(\d{1,2})\s*(?:de\s+)?([a-z]+)(?:\s*(?:de|del)?\s*(\d{4}))?/);
    if (esMatch) {
      const dayNum = parseInt(esMatch[1], 10);
      const monthNum = SPANISH_MONTHS[esMatch[2]];
      const yearNum = esMatch[3] ? parseInt(esMatch[3], 10) : defaultYear;
      if (monthNum && dayNum >= 1 && dayNum <= 31) {
        return `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
      }
    }
    return null;
  }

  function parseExcelStatus(val) {
    const s = normHeader(val);
    if (['hecho', 'hecha', 'completado', 'completada', 'listo', 'lista', 'si', 'done', 'ok', '1', 'true'].includes(s)) {
      return 'completado';
    }
    if (['en progreso', 'en_progreso', 'proceso'].includes(s)) return 'en_progreso';
    return 'pendiente';
  }

  function parseExcelCategory(val) {
    const s = normHeader(val);
    if (s.includes('viaje')) return 'viaje';
    if (s.includes('sala')) return 'sala_plena';
    if (s.includes('finan')) return 'gestion_financiera';
    return 'reunion';
  }

  els.importExcelBtn.addEventListener('click', () => {
    parsedImportRows = [];
    els.importRoomLabel.textContent = state.roomId;
    els.excelFileInput.value = '';
    els.importPreviewBox.style.display = 'none';
    els.confirmImportBtn.disabled = true;
    els.importModal.classList.add('open');
  });

  els.closeImportModal.addEventListener('click', () => els.importModal.classList.remove('open'));
  els.cancelImportBtn.addEventListener('click', () => els.importModal.classList.remove('open'));

  async function processExcelFile() {
    const file = els.excelFileInput.files && els.excelFileInput.files[0];
    if (!file) return;
    const defaultYear = parseInt(els.importDefaultYear.value || '2026', 10);
    try {
      await loadXlsxSdk();
      const buf = await file.arrayBuffer();
      const wb = window.XLSX.read(buf, { type: 'array', cellDates: true });

      parsedImportRows = [];
      let skippedHolidays = 0;

      for (const sheetName of wb.SheetNames) {
        const sheet = wb.Sheets[sheetName];
        const matrix = window.XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
        if (!matrix || matrix.length === 0) continue;

        let headerRowIdx = -1;
        let colDate = -1;
        let colTitle = -1;
        let colStatus = -1;
        let colStart = -1;
        let colEnd = -1;
        let colCat = -1;
        let colResp = -1;
        let colDesc = -1;

        // Buscar fila de encabezados dentro de las primeras 15 filas (priorizar fila que tenga Fecha y Tema/Actividad)
        for (let r = 0; r < Math.min(15, matrix.length); r++) {
          const row = matrix[r] || [];
          const norms = row.map(normHeader);
          const dIdx = norms.findIndex((h) => h.length <= 30 && (h === 'fecha' || h === 'date' || h === 'dia' || h.includes('fecha')));
          const tIdx = norms.findIndex((h, idx) =>
            idx !== dIdx && h.length <= 30 && (
              h.includes('actividad') || h.includes('tema') || h.includes('asunto') ||
              h.includes('titulo') || h.includes('tarea') || h.includes('evento') || h.includes('descripcion')
            )
          );
          if (dIdx !== -1 && tIdx !== -1) {
            headerRowIdx = r;
            colDate = dIdx;
            colTitle = tIdx;
            colStatus = norms.findIndex((h) => h.length <= 30 && (h.includes('estado') || h.includes('hecho') || h.includes('completad') || h.includes('cumpl')));
            colStart = norms.findIndex((h) => h.length <= 30 && (h === 'hora' || h.includes('hora inicio') || h === 'inicio'));
            colEnd = norms.findIndex((h) => h.length <= 30 && (h.includes('hora fin') || h === 'fin'));
            colCat = norms.findIndex((h) => h.length <= 30 && (h.includes('categoria') || h.includes('tipo')));
            colResp = norms.findIndex((h) => h.length <= 30 && (h === 'area' || h.includes('responsable') || h.includes('encargado') || h.includes('asignado') || h.includes('comisionado') || h.includes('dependencia')));
            colDesc = norms.findIndex((h) => h.length <= 30 && (h.includes('observacion') || h.includes('nota') || h.includes('detalle')));
            break;
          }
        }

        let lastDateStr = null;
        const startRow = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;

        for (let r = startRow; r < matrix.length; r++) {
          const row = matrix[r] || [];
          if (row.every((c) => String(c ?? '').trim() === '')) continue;

          // Detectar fecha en la columna de fecha o escaneando la fila
          let dateStr = colDate !== -1 ? parseExcelDate(row[colDate], defaultYear) : null;
          let detectedDateCol = colDate;

          if (!dateStr) {
            for (let c = 0; c < row.length; c++) {
              if (c === colTitle) continue;
              const candidate = parseExcelDate(row[c], defaultYear);
              if (candidate) {
                dateStr = candidate;
                detectedDateCol = c;
                break;
              }
            }
          }

          if (dateStr) {
            lastDateStr = dateStr;
          } else if (lastDateStr) {
            dateStr = lastDateStr;
          }

          // Detectar título/actividad en la columna detectada o la celda de texto más representativa
          let titleStr = colTitle !== -1 ? String(row[colTitle] ?? '').trim() : '';
          if (!titleStr) {
            let best = '';
            for (let c = 0; c < row.length; c++) {
              if (c === detectedDateCol || c === colStatus || c === colStart || c === colEnd) continue;
              const txt = String(row[c] ?? '').trim();
              if (!txt || /^\d{1,3}$/.test(txt)) continue;
              if (parseExcelDate(txt, defaultYear)) continue;
              if (txt.length > best.length) best = txt;
            }
            titleStr = best;
          }

          if (!dateStr || !titleStr) continue;
          if (['tema', 'actividad', 'asunto'].includes(normHeader(titleStr))) continue;
          if (getHolidayName(dateStr)) {
            skippedHolidays += 1;
            continue;
          }

          const obsText = colDesc !== -1 ? String(row[colDesc] ?? '').trim() : '';
          const fullDesc = titleStr.length > 140
            ? (obsText ? `${titleStr}\n\nObservación: ${obsText}` : titleStr)
            : obsText;

          parsedImportRows.push({
            title: titleStr.length > 140 ? titleStr.slice(0, 137) + '...' : titleStr,
            date: dateStr,
            startTime: colStart !== -1 && row[colStart] ? String(row[colStart]).slice(0, 5) : '',
            endTime: colEnd !== -1 && row[colEnd] ? String(row[colEnd]).slice(0, 5) : '',
            category: colCat !== -1 ? parseExcelCategory(row[colCat]) : 'reunion',
            priority: 'media',
            status: colStatus !== -1 ? parseExcelStatus(row[colStatus]) : 'pendiente',
            modality: 'presencial',
            assignees: colResp !== -1 && row[colResp]
              ? String(row[colResp]).split(',').map((s) => s.trim()).filter(Boolean)
              : [],
            description: fullDesc,
            checklist: []
          });
        }

        if (parsedImportRows.length > 0) break;
      }

      if (parsedImportRows.length === 0) {
        showToast('No se encontraron filas con Fecha y Actividad válidas');
        els.importPreviewBox.style.display = 'none';
        els.confirmImportBtn.disabled = true;
        return;
      }

      els.importSummary.textContent = `${parsedImportRows.length} actividad(es) listas para importar` + (skippedHolidays ? ` (${skippedHolidays} omitida(s) por caer en festivo)` : '');
      els.importPreviewBody.innerHTML = parsedImportRows.slice(0, 50).map((r) => `
        <tr>
          <td>${escapeHtml(r.date)}</td>
          <td>${escapeHtml(r.title)}</td>
          <td>${r.status === 'completado' ? '✅ Hecha' : '⏳ Falta'}</td>
        </tr>
      `).join('');
      els.importPreviewBox.style.display = 'block';
      els.confirmImportBtn.disabled = false;
    } catch (err) {
      showToast('Error leyendo el archivo: ' + err.message);
    }
  }

  els.excelFileInput.addEventListener('change', processExcelFile);
  els.importDefaultYear.addEventListener('change', processExcelFile);

  els.confirmImportBtn.addEventListener('click', async () => {
    if (!parsedImportRows.length) return;
    els.confirmImportBtn.disabled = true;
    els.confirmImportBtn.textContent = 'Importando...';

    if (state.mode === 'supabase' && state.supabase) {
      const dbRows = parsedImportRows.map((ev) => ({
        room_id: state.roomId,
        title: ev.title,
        description: ev.description,
        date: ev.date,
        start_time: ev.startTime,
        end_time: ev.endTime,
        category: ev.category,
        priority: ev.priority,
        status: ev.status,
        modality: ev.modality,
        assignees: ev.assignees,
        checklist: ev.checklist,
        created_by: state.user.userName,
        updated_by: state.user.userName,
        updated_at: new Date().toISOString(),
        version: 1
      }));
      const { data, error } = await state.supabase.from('agenda_events').insert(dbRows).select();
      if (!error && data) {
        data.map(mapRowToEvent).forEach((ev) => {
          if (!state.events.some((x) => x.id === ev.id)) state.events.push(ev);
        });
        await sbLogActivity(`importó ${data.length} actividades desde Excel`, state.roomId);
        renderAgenda();
        showToast(`✅ ${data.length} actividades importadas`);
      } else {
        showToast('Error al importar a Supabase');
      }
    } else {
      parsedImportRows.forEach((ev) => wsSend({ type: 'create_event', event: ev }));
      showToast(`✅ ${parsedImportRows.length} actividades importadas`);
    }

    els.confirmImportBtn.textContent = 'Importar actividades';
    els.importModal.classList.remove('open');
  });

  // Share Modal
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Enlace copiado al portapapeles');
    } catch {
      showToast(`Copia este enlace: ${text}`);
    }
  }

  function buildRoomUrl(baseOrigin) {
    const u = new URL(baseOrigin);
    u.searchParams.set('room', state.roomId);
    return u.toString();
  }

  els.copyLinkBtn.addEventListener('click', async () => {
    els.shareRoomName.textContent = state.roomId;
    const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    let serverInfo = { lanUrls: [], publicUrl: null };
    try {
      const res = await fetch('/api/server-info');
      if (res.ok) serverInfo = await res.json();
    } catch {
      // ignore
    }

    const currentUrl = buildRoomUrl(window.location.origin);
    const lanUrl = serverInfo.lanUrls && serverInfo.lanUrls[0] ? buildRoomUrl(serverInfo.lanUrls[0]) : null;
    const publicUrl = !isLocalHost
      ? currentUrl
      : (serverInfo.publicUrl ? buildRoomUrl(serverInfo.publicUrl) : null);

    const sections = [];

    if (publicUrl) {
      sections.push(`
        <div class="share-section">
          <div class="share-section-title">
            <span>🌍 Enlace público (cualquier lugar)</span>
            <span class="badge badge-baja">Listo</span>
          </div>
          <div class="share-url-row">
            <input type="text" readonly value="${escapeHtml(publicUrl)}" />
            <button type="button" class="btn-primary copy-share-btn" data-url="${escapeHtml(publicUrl)}">Copiar</button>
          </div>
        </div>
      `);
    } else {
      sections.push(`
        <div class="share-section">
          <div class="share-section-title">
            <span>🌍 Acceso desde otros lugares (Internet)</span>
            <span class="badge badge-alta">Requiere túnel o nube</span>
          </div>
          <p class="share-warning">Estás ejecutando la agenda en tu equipo local (${escapeHtml(window.location.hostname)}). Un enlace local no funciona fuera de tu red.</p>
          <p class="form-hint">Para que entren personas desde cualquier lugar ahora mismo, abre otra terminal y ejecuta:</p>
          <code class="share-code">npx localtunnel --port ${serverInfo.port || 3000}</code>
          <p class="form-hint">Luego comparte la URL <strong>https://...loca.lt/?room=${escapeHtml(state.roomId)}</strong> que te entregue, o despliega el proyecto en Render/Railway.</p>
        </div>
      `);
    }

    if (lanUrl) {
      sections.push(`
        <div class="share-section">
          <div class="share-section-title">
            <span>📶 Misma red Wi-Fi / Oficina</span>
          </div>
          <div class="share-url-row">
            <input type="text" readonly value="${escapeHtml(lanUrl)}" />
            <button type="button" class="btn-secondary copy-share-btn" data-url="${escapeHtml(lanUrl)}">Copiar</button>
          </div>
        </div>
      `);
    }

    els.shareModalBody.innerHTML = sections.join('');
    els.shareModalBody.querySelectorAll('.copy-share-btn').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.url));
    });

    els.shareModal.classList.add('open');
  });

  els.closeShareModal.addEventListener('click', () => els.shareModal.classList.remove('open'));

  // Navigation & Views
  els.todayBtn.addEventListener('click', () => {
    state.anchorDate = new Date();
    renderAgenda();
  });

  els.prevPeriodBtn.addEventListener('click', () => {
    if (state.view === 'week') {
      state.anchorDate.setDate(state.anchorDate.getDate() - 7);
    } else if (state.view === 'month') {
      state.anchorDate.setMonth(state.anchorDate.getMonth() - 1);
    }
    renderAgenda();
  });

  els.nextPeriodBtn.addEventListener('click', () => {
    if (state.view === 'week') {
      state.anchorDate.setDate(state.anchorDate.getDate() + 7);
    } else if (state.view === 'month') {
      state.anchorDate.setMonth(state.anchorDate.getMonth() + 1);
    }
    renderAgenda();
  });

  els.viewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      els.viewBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.view = btn.dataset.view;
      renderAgenda();
    });
  });

  els.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderAgenda();
  });

  function syncLegendChips() {
    document.querySelectorAll('.legend-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.cat === state.filterCategory);
    });
  }

  els.filterCategory.addEventListener('change', (e) => {
    state.filterCategory = e.target.value;
    syncLegendChips();
    renderAgenda();
  });

  document.querySelectorAll('.legend-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const cat = chip.dataset.cat;
      state.filterCategory = state.filterCategory === cat ? 'all' : cat;
      els.filterCategory.value = state.filterCategory;
      syncLegendChips();
      renderAgenda();
    });
  });

  els.filterStatus.addEventListener('change', (e) => {
    state.filterStatus = e.target.value;
    renderAgenda();
  });

  // Activity Drawer
  els.toggleActivityBtn.addEventListener('click', () => {
    els.activityPanel.classList.toggle('collapsed');
  });
  els.closeActivityBtn.addEventListener('click', () => {
    els.activityPanel.classList.add('collapsed');
  });

  // Theme Toggle
  els.themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'light' ? 'dark' : 'light');
  });

  // Close modals on Escape or backdrop click
  [els.eventModal, els.profileModal, els.roomModal, els.shareModal, els.importModal, els.dayPreviewModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        if (modal === els.eventModal) closeEventModal();
        else modal.classList.remove('open');
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (els.eventModal.classList.contains('open')) closeEventModal();
      els.profileModal.classList.remove('open');
      els.roomModal.classList.remove('open');
      els.shareModal.classList.remove('open');
      els.importModal.classList.remove('open');
      els.dayPreviewModal.classList.remove('open');
    }
  });

  // --- Init ---
  async function bootstrap() {
    els.importExcelBtn.style.display = state.roomId === 'general' ? 'none' : 'inline-flex';
    initTheme();
    renderProfileUI();
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const cfg = await res.json();
        if (cfg.supabaseUrl && cfg.supabaseAnonKey) {
          await connectSupabase(cfg.supabaseUrl, cfg.supabaseAnonKey);
          return;
        }
      }
    } catch {
      // fallback a WebSocket local
    }
    connectWS();
  }

  bootstrap();
})();
