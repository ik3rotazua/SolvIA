// Simulador de las herramientas de ticketing (Jira, ServiceNow y EKTNET).
//
// Hace de «la otra parte» de la integración para que la demo sea de verdad: cada herramienta
// tiene su propia dirección (/sim/itsm/<herramienta>/api/v1), su numeración y su vocabulario
// de campos, y hay una pantalla para verlas (/ticketing/). El conector les habla por HTTP con
// token, y el simulador avisa a la app por webhook cuando alguien escribe en él.
//
// Importante: imita el vocabulario de cada herramienta, no su API real. Las rutas son las
// mismas para las tres.
import { db, bus, guardar } from './datos.js';
import { TOKEN_API, SECRETO_WEBHOOK, AGENTE_USUARIO, HERRAMIENTAS } from './ticketing.js';

const iso = () => new Date().toISOString();
/** Campos cuyos cambios se anotan en la actividad del incidente. */
const SEGUIDOS = ['estado', 'equipo', 'nivel', 'tecnico', 'prioridad', 'tipo', 'servicio', 'solucion'];

export const webhook = { url: '' }; // la fija server.js al arrancar

function resumen(i) {
  const H = HERRAMIENTAS[i.tool], c = H.campos, f = i.fields;
  return {
    number: i.number, tool: i.tool, toolName: H.nombre,
    caso: f[c.caso], titulo: f[c.asunto], empresa: f[c.cliente], grupo: f[c.equipo], nivel: f[c.nivel],
    estado: f[c.estado], asignado: f[c.tecnico], prioridad: f[c.prioridad],
    opened_at: i.opened_at, updated_at: i.updated_at, actividad: i.activity.length, adjuntos: i.attachments.length,
  };
}

/** Crea un incidente en una herramienta. También lo usa la semilla para el histórico. */
export function crearIncidente(tool, campos, cuando = iso()) {
  const H = HERRAMIENTAS[tool];
  if (db.itsm.seq[tool] == null) db.itsm.seq[tool] = H.inicio;
  const i = {
    number: H.prefijo + String(++db.itsm.seq[tool]).padStart(H.digitos, '0'), tool,
    opened_at: cuando, updated_at: cuando, fields: { ...campos }, activity: [], attachments: [],
  };
  i.activity.push({ at: cuando, type: 'system', author: 'API · Integra Asiste', text: `Creado desde Integra Asiste (${campos[H.campos.caso] || 'sin referencia'}).` });
  db.itsm.incidentes.unshift(i);
  return i;
}

/**
 * API del simulador. Devuelve { status, datos }.
 *   tool    herramienta de la ruta (jira, servicenow, ektnet), o «todas» para listar las tres
 *   partes  segmentos tras /sim/itsm/<tool>/api/v1/
 */
export async function apiItsm({ metodo, tool, partes, cuerpo, cabeceras }) {
  const esConector = String(cabeceras['user-agent'] || '').startsWith(AGENTE_USUARIO);
  if (esConector && db.integracion.caida) {
    return { status: 503, datos: { error: 'Servicio no disponible (caída simulada de la herramienta de ticketing)' } };
  }
  if (cabeceras.authorization !== 'Bearer ' + TOKEN_API) {
    return { status: 401, datos: { error: 'Token no válido' } };
  }
  if (partes[0] !== 'incidents') return { status: 404, datos: { error: 'Recurso desconocido' } };
  const [, numero, sub] = partes;
  const c = cuerpo || {};

  if (tool === 'todas') {
    if (metodo === 'GET' && !numero) {
      return { status: 200, datos: { result: db.itsm.incidentes.map(resumen), herramientas: Object.values(HERRAMIENTAS).map(h => ({ id: h.id, nombre: h.nombre })) } };
    }
    return { status: 405, datos: { error: 'Indica la herramienta en la ruta' } };
  }
  const H = HERRAMIENTAS[tool];
  if (!H) return { status: 404, datos: { error: 'Herramienta desconocida: ' + tool } };

  if (!numero) {
    if (metodo === 'GET') return { status: 200, datos: { result: db.itsm.incidentes.filter(i => i.tool === tool).map(resumen) } };
    if (metodo === 'POST') {
      const i = crearIncidente(tool, c);
      guardar();
      bus.emit('itsm');
      return { status: 201, datos: { number: i.number, url: `/ticketing/#${tool}/${i.number}` } };
    }
    return { status: 405, datos: { error: 'Método no permitido' } };
  }

  const i = db.itsm.incidentes.find(x => x.tool === tool && x.number === numero);
  if (!i) return { status: 404, datos: { error: `No existe ${numero} en ${H.nombre}` } };

  if (!sub) {
    if (metodo === 'GET') return { status: 200, datos: { result: { ...resumen(i), fields: i.fields, activity: i.activity, attachments: i.attachments } } };
    if (metodo === 'PATCH') {
      const cuando = iso();
      const seguidos = new Set(SEGUIDOS.map(k => H.campos[k]));
      for (const [campo, valor] of Object.entries(c)) {
        if (String(valor ?? '') === String(i.fields[campo] ?? '')) continue;
        if (seguidos.has(campo)) {
          i.activity.push({ at: cuando, type: 'field', author: 'API · Integra Asiste', text: `${campo}: ${i.fields[campo] || '—'} → ${valor || '—'}` });
        }
        i.fields[campo] = valor;
      }
      i.updated_at = cuando;
      guardar();
      bus.emit('itsm');
      return { status: 200, datos: { number: i.number } };
    }
    return { status: 405, datos: { error: 'Método no permitido' } };
  }

  if (metodo !== 'POST') return { status: 405, datos: { error: 'Método no permitido' } };
  const cuando = iso();

  if (sub === 'comments') {
    i.activity.push({ at: cuando, type: c.internal ? 'work_note' : 'comment', author: c.author || 'Integra Asiste', text: String(c.text || '') });
  } else if (sub === 'attachments') {
    i.attachments.push({ file_name: c.file_name, content_type: c.content_type, size: c.size, url: c.url, at: cuando });
    i.activity.push({ at: cuando, type: 'attachment', author: c.author || 'Integra Asiste', text: 'Adjunto: ' + c.file_name });
  } else if (sub === 'work_notes') {
    // Nota escrita por alguien DENTRO de la herramienta de ticketing: se avisa a la app por webhook.
    const texto = String(c.text || '').trim();
    if (!texto) return { status: 400, datos: { error: 'La nota está vacía' } };
    const autor = String(c.author || 'Operador');
    i.activity.push({ at: cuando, type: 'work_note', author: `${autor} (en ${H.nombre})`, text: texto });
    i.updated_at = cuando;
    guardar();
    bus.emit('itsm');
    let entregado = false;
    try {
      const r = await fetch(webhook.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Webhook-Secreto': SECRETO_WEBHOOK },
        body: JSON.stringify({ evento: 'work_note.added', tool, toolName: H.nombre, number: i.number, author: autor, text: texto }),
        signal: AbortSignal.timeout(5000),
      });
      entregado = r.ok;
    } catch { entregado = false; }
    return { status: 201, datos: { number: i.number, webhook: entregado ? 'entregado' : 'fallido' } };
  } else {
    return { status: 404, datos: { error: 'Recurso desconocido' } };
  }
  i.updated_at = cuando;
  guardar();
  bus.emit('itsm');
  return { status: 201, datos: { number: i.number } };
}
