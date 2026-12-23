/* Period tallies over the existing history object.
   Reads through inspectRecord so lazy archive days are not copied into a second store. */
import { fardSlotDone, FARD_KEYS } from './weekly-cycle.js';
import { inspectRecord } from './record-store.js';

function countFlags(bag) {
  return Object.values(bag || {}).filter(Boolean).length;
}

export function layerHits(record, date) {
  const safe = record || {};
  const fard = FARD_KEYS.filter(key => fardSlotDone(safe.fard, key, date)).length;
  const sunnah = countFlags(safe.sunnah);
  const nafl = countFlags(safe.nafl);
  const voluntary = countFlags(safe.voluntary) + (Number(safe.otherNafl) > 0 ? 1 : 0);
  let rakahs = 0;
  for (const value of Object.values(safe.rakahs || {})) rakahs += Number(value) || 0;
  if (Number(safe.otherNafl) > 0) rakahs += Number(safe.otherNafl) || 0;
  return {
    fard, sunnah, nafl, voluntary, rakahs,
    any: fard > 0 || sunnah > 0 || nafl > 0 || voluntary > 0
  };
}

export function summariseKeys(history, keys, filters = {}) {
  const use = {
    fard: filters.fard !== false,
    sunnah: filters.sunnah !== false,
    nafl: filters.nafl !== false,
    voluntary: filters.voluntary !== false
  };
  const out = { days: 0, fard: 0, sunnah: 0, nafl: 0, voluntary: 0, rakahs: 0 };
  for (const key of keys) {
    const record = inspectRecord(history, key);
    if (!record) continue;
    const hit = layerHits(record, new Date(`${key}T12:00:00`));
    if (!hit.any) continue;
    out.days++;
    if (use.fard) out.fard += hit.fard;
    if (use.sunnah) out.sunnah += hit.sunnah;
    if (use.nafl) out.nafl += hit.nafl;
    if (use.voluntary) out.voluntary += hit.voluntary;
    out.rakahs += hit.rakahs;
  }
  return out;
}
