import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'agenda.json');

function formatDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createSeedRoom() {
  const now = new Date().toISOString();
  return {
    events: [
      {
        id: crypto.randomUUID(),
        title: 'Reunión de sincronización semanal',
        description: 'Revisión de objetivos de la semana, bloqueos y asignación de tareas del equipo.',
        date: formatDateOffset(0),
        startTime: '09:30',
        endTime: '10:30',
        category: 'reunion',
        priority: 'alta',
        status: 'pendiente',
        modality: 'presencial',
        assignees: ['Ana', 'Carlos', 'Sofía'],
        checklist: [
          { id: crypto.randomUUID(), text: 'Revisar avances del sprint', done: true },
          { id: crypto.randomUUID(), text: 'Definir prioridades de entrega', done: false }
        ],
        createdBy: 'Sistema',
        updatedBy: 'Sistema',
        updatedAt: now,
        version: 1
      },
      {
        id: crypto.randomUUID(),
        title: 'Diseño de interfaz colaborativa',
        description: 'Ajustar flujos de edición en tiempo real y estados de presencia.',
        date: formatDateOffset(0),
        startTime: '14:00',
        endTime: '16:00',
        category: 'diseno',
        priority: 'media',
        status: 'en_progreso',
        assignees: ['Sofía'],
        checklist: [
          { id: crypto.randomUUID(), text: 'Definir paleta de avatares', done: true },
          { id: crypto.randomUUID(), text: 'Validar vista móvil', done: false }
        ],
        createdBy: 'Sistema',
        updatedBy: 'Sistema',
        updatedAt: now,
        version: 1
      },
      {
        id: crypto.randomUUID(),
        title: 'Entrega de prototipo al cliente',
        description: 'Presentación de la demo funcional y recopilación de feedback.',
        date: formatDateOffset(2),
        startTime: '11:00',
        endTime: '12:00',
        category: 'entrega',
        priority: 'alta',
        status: 'pendiente',
        assignees: ['Ana', 'Carlos'],
        checklist: [],
        createdBy: 'Sistema',
        updatedBy: 'Sistema',
        updatedAt: now,
        version: 1
      }
    ],
    activity: [
      {
        id: crypto.randomUUID(),
        userName: 'Sistema',
        userColor: '#6366f1',
        action: 'inicializó la agenda colaborativa',
        targetTitle: 'Agenda de equipo',
        timestamp: now
      }
    ]
  };
}

class AgendaStore {
  constructor() {
    this.data = { rooms: {} };
    this.saveTimer = null;
    this.load();
  }

  load() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.rooms === 'object') {
          this.data = parsed;
        }
      } else {
        this.data.rooms.general = createSeedRoom();
        this.saveNow();
      }
    } catch (err) {
      console.error('Error cargando datos de agenda:', err);
      this.data = { rooms: { general: createSeedRoom() } };
    }
  }

  scheduleSave() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveNow(), 150);
  }

  saveNow() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmpFile = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tmpFile, DATA_FILE);
    } catch (err) {
      console.error('Error guardando datos de agenda:', err);
    }
  }

  getRoom(roomId = 'general') {
    const cleanId = String(roomId || 'general').trim().toLowerCase().slice(0, 64) || 'general';
    if (!this.data.rooms[cleanId]) {
      this.data.rooms[cleanId] = cleanId === 'general'
        ? createSeedRoom()
        : { events: [], activity: [] };
      this.scheduleSave();
    }
    return this.data.rooms[cleanId];
  }

  addActivity(roomId, { userName, userColor, action, targetTitle }) {
    const room = this.getRoom(roomId);
    const entry = {
      id: crypto.randomUUID(),
      userName,
      userColor,
      action,
      targetTitle,
      timestamp: new Date().toISOString()
    };
    room.activity.unshift(entry);
    if (room.activity.length > 60) {
      room.activity = room.activity.slice(0, 60);
    }
    this.scheduleSave();
    return entry;
  }

  createEvent(roomId, payload, user) {
    const room = this.getRoom(roomId);
    const now = new Date().toISOString();
    const event = {
      id: crypto.randomUUID(),
      title: String(payload.title || 'Sin título').trim().slice(0, 140),
      description: String(payload.description || '').trim().slice(0, 2000),
      date: String(payload.date || formatDateOffset(0)),
      startTime: String(payload.startTime || '09:00'),
      endTime: String(payload.endTime || '10:00'),
      category: String(payload.category || 'reunion'),
      priority: String(payload.priority || 'media'),
      status: String(payload.status || 'pendiente'),
      modality: String(payload.modality || 'presencial'),
      assignees: Array.isArray(payload.assignees)
        ? payload.assignees.map((a) => String(a).trim()).filter(Boolean).slice(0, 20)
        : [],
      checklist: Array.isArray(payload.checklist)
        ? payload.checklist.map((item) => ({
            id: item.id || crypto.randomUUID(),
            text: String(item.text || '').trim().slice(0, 200),
            done: Boolean(item.done)
          })).filter((i) => i.text)
        : [],
      createdBy: user.userName,
      updatedBy: user.userName,
      updatedAt: now,
      version: 1
    };
    room.events.push(event);
    const activity = this.addActivity(roomId, {
      userName: user.userName,
      userColor: user.userColor,
      action: 'creó',
      targetTitle: event.title
    });
    this.scheduleSave();
    return { event, activity };
  }

  updateEvent(roomId, payload, user) {
    const room = this.getRoom(roomId);
    const idx = room.events.findIndex((e) => e.id === payload.id);
    if (idx === -1) return null;

    const existing = room.events[idx];
    const now = new Date().toISOString();
    const updated = {
      ...existing,
      title: payload.title !== undefined ? String(payload.title).trim().slice(0, 140) || 'Sin título' : existing.title,
      description: payload.description !== undefined ? String(payload.description).trim().slice(0, 2000) : existing.description,
      date: payload.date !== undefined ? String(payload.date) : existing.date,
      startTime: payload.startTime !== undefined ? String(payload.startTime) : existing.startTime,
      endTime: payload.endTime !== undefined ? String(payload.endTime) : existing.endTime,
      category: payload.category !== undefined ? String(payload.category) : existing.category,
      priority: payload.priority !== undefined ? String(payload.priority) : existing.priority,
      status: payload.status !== undefined ? String(payload.status) : existing.status,
      modality: payload.modality !== undefined ? String(payload.modality) : (existing.modality || 'presencial'),
      assignees: payload.assignees !== undefined
        ? (Array.isArray(payload.assignees) ? payload.assignees.map((a) => String(a).trim()).filter(Boolean).slice(0, 20) : [])
        : existing.assignees,
      checklist: payload.checklist !== undefined
        ? (Array.isArray(payload.checklist)
            ? payload.checklist.map((item) => ({
                id: item.id || crypto.randomUUID(),
                text: String(item.text || '').trim().slice(0, 200),
                done: Boolean(item.done)
              })).filter((i) => i.text)
            : [])
        : existing.checklist,
      updatedBy: user.userName,
      updatedAt: now,
      version: (existing.version || 1) + 1
    };

    room.events[idx] = updated;

    let action = 'actualizó';
    if (existing.status !== updated.status && updated.status === 'completado') {
      action = 'completó';
    } else if (existing.date !== updated.date) {
      action = `reprogramó al ${updated.date}`;
    }

    const activity = this.addActivity(roomId, {
      userName: user.userName,
      userColor: user.userColor,
      action,
      targetTitle: updated.title
    });
    this.scheduleSave();
    return { event: updated, activity };
  }

  deleteEvent(roomId, eventId, user) {
    const room = this.getRoom(roomId);
    const idx = room.events.findIndex((e) => e.id === eventId);
    if (idx === -1) return null;

    const [removed] = room.events.splice(idx, 1);
    const activity = this.addActivity(roomId, {
      userName: user.userName,
      userColor: user.userColor,
      action: 'eliminó',
      targetTitle: removed.title
    });
    this.scheduleSave();
    return { eventId, activity };
  }
}

export const store = new AgendaStore();
