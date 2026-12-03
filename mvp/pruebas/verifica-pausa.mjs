// Comprobación del punto de pausa (ver LEEME-IA.md, sección 2).
// Arranca un servidor temporal y recorre por la API los cuatro guiones de la demo contra el
// servidor ya migrado, más la sincronización con las tres herramientas de ticketing, el
// técnico dedicado y la devolución al CAU. No sustituye a `npm test`: es un resumen rápido y
// legible de lo mismo.
//   node pruebas/verifica-pausa.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const { FLUJOS, crearApi, agente } = await import(pathToFileURL(path.join(RAIZ, 'public/demo/guiones.js')).href);
const PUERTO = 4696;
const BASE = `http://127.0.0.1:${PUERTO}`;
const datos = fs.mkdtempSync(path.join(os.tmpdir(), 'ia-verifica-'));
const api = crearApi(BASE);
const espera = ms => new Promise(r => setTimeout(r, ms));
let salida = '';
const srv = spawn(process.execPath, ['server.js'], { cwd: RAIZ, env: { ...process.env, PORT: String(PUERTO), IA_DATOS: datos } });
srv.stdout.on('data', d => { salida += d; });
srv.stderr.on('data', d => { salida += d; });
let ok = true;
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(BASE + '/api/salud')).ok) break; } catch { /* aún no escucha */ }
    await espera(150);
  }
  for (const f of FLUJOS) {
    const m = {};
    try {
      for (const paso of f.pasos) { if (!paso.soloNavegador) await paso.hacer({ api, m }); }
      const t = await api.pedir(agente('laura'), 'GET', '/api/tickets/' + m.ticketId);
      console.log(`Flujo ${f.id}: ${t.id} · flujo ${t.flujo} · ${t.estado} · canal ${t.canal} · ${t.prioridad} · ruta ${t.ruta.map(r => r.equipo).join(' > ')} · evidencias ${t.evidencias.length}`);
      for (const e of t.eventos.filter(x => x.tipo === 'escalado')) {
        console.log(`    salto a ${e.datos.a.equipo}: regla ${e.datos.regla ? e.datos.regla.id + ' (' + e.datos.regla.motivos.join(', ') + ')' : '—'}${e.datos.corregida ? ' · CORREGIDA' : ''}`);
      }
      if (t.flujo !== f.id || t.estado !== 'cerrado') { ok = false; console.log('    ✘ no coincide con lo esperado'); }
    } catch (e) { ok = false; console.log(`Flujo ${f.id}: ✘ ${e.message}`); }
  }
  await espera(1500);
  const integ = await api.pedir(null, 'GET', '/api/integracion');
  console.log('Ticketing:', integ.herramientas.map(h => `${h.nombre} ${h.casos}`).join(' · '), '· cola', integ.cola.length, '· estado', integ.estado);
  if (integ.cola.length || integ.estado !== 'conectado') ok = false;

  // Técnico dedicado: Gestoría Lumen tiene a Samuel en Soporte N2.
  const c = await api.pedir(agente('laura'), 'POST', '/api/tickets', { canal: 'telefono', contactoId: 'carlos', descripcion: 'El portátil no enciende desde esta mañana.', servicio: 'puesto', tipo: 'averia' });
  const esc = await api.pedir(agente('laura'), 'POST', `/api/tickets/${c.id}/escalar`, { destino: 'sg-n2', motivo: 'No arranca tras las comprobaciones básicas.', kbNingunoAplica: true });
  console.log(`Técnico dedicado: ${esc.id} en ${esc.equipo}, técnico ${esc.tecnico}, estado ${esc.estado}`);
  if (esc.tecnico !== 'samuel') ok = false;

  // Devolución al CAU: no exige revisar la KB ni cuenta como corrección de las reglas.
  const dev = await api.pedir(agente('samuel'), 'POST', `/api/tickets/${c.id}/escalar`, { destino: 'cau', motivo: 'No es de Soporte N2: es una avería del cargador, hay que gestionar la garantía.' });
  const ult = dev.eventos.filter(e => e.tipo === 'escalado').pop();
  console.log(`Devolución al CAU: ${dev.id} en ${dev.equipo} · devolucion=${ult.datos.devolucion} · corregida=${ult.datos.corregida}`);
  if (dev.equipo !== 'cau' || !ult.datos.devolucion || ult.datos.corregida) ok = false;
} finally {
  srv.kill();
  await espera(300);
  try { fs.rmSync(datos, { recursive: true, force: true }); } catch { /* puede seguir bloqueado un instante */ }
}
if (salida.includes('[error]')) {
  ok = false;
  console.log('Errores del servidor:\n' + salida.split('\n').filter(l => l.includes('rror')).slice(0, 12).join('\n'));
}
console.log(ok ? '\nVERIFICACIÓN CORRECTA' : '\nVERIFICACIÓN CON FALLOS');
process.exit(ok ? 0 : 1);
