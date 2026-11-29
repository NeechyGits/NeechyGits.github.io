// Local save for the 3D slice: settings and progress in one versioned localStorage key ('vr3d-save').
// Every field is validated on load. Unreadable data is backed up once under 'vr3d-save-corrupt' and replaced by defaults,
// and out-of-range fields are repaired one by one, so a damaged save never stops the game from starting.
// Nothing leaves the device. Keys from the 2D game ('vr-quality', 'vesper-save') are never read or written here.
export const KEY = 'vr3d-save', BACKUP = 'vr3d-save-corrupt', VERSION = 1;
export const defaults = () => ({ v: VERSION, settings: { sens: 1, invertY: false, hints: true, reduceFlashes: false }, progress: { tutorialDone: false, runs: 0, wins: 0, bestKills: 0, bestSurvived: 0 } });
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d), bool = (v, d) => (typeof v === 'boolean' ? v : d), int = (v, lo, hi, d) => Math.round(num(v, lo, hi, d));
function clean(raw) {
  const d = defaults(), s = raw && typeof raw.settings === 'object' && raw.settings || {}, p = raw && typeof raw.progress === 'object' && raw.progress || {};
  const out = { v: VERSION,
    settings: { sens: num(s.sens, .2, 3, d.settings.sens), invertY: bool(s.invertY, false), hints: bool(s.hints, true), reduceFlashes: bool(s.reduceFlashes, false) },
    progress: { tutorialDone: bool(p.tutorialDone, false), runs: int(p.runs, 0, 1e6, 0), wins: int(p.wins, 0, 1e6, 0), bestKills: int(p.bestKills, 0, 1e5, 0), bestSurvived: num(p.bestSurvived, 0, 1e5, 0) } };
  return out;
}
const store = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
// returns { data, status } with status 'new' | 'ok' | 'repaired' | 'corrupt' | 'unavailable'
export function load() {
  const ls = store(); if (!ls) return { data: defaults(), status: 'unavailable' };
  let txt; try { txt = ls.getItem(KEY); } catch (e) { return { data: defaults(), status: 'unavailable' }; }
  if (txt === null) return { data: defaults(), status: 'new' };
  let raw; try { raw = JSON.parse(txt); } catch (e) { raw = undefined; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { try { ls.setItem(BACKUP, String(txt).slice(0, 4000)); } catch (e) { } const data = defaults(); write(data); return { data, status: 'corrupt' }; }
  const data = clean(raw), d = defaults(), pick = (o, ref) => Object.fromEntries(Object.keys(ref).map(k => [k, o && typeof o === 'object' ? o[k] : undefined]));
  const same = raw.v === VERSION && JSON.stringify(data) === JSON.stringify({ v: VERSION, settings: pick(raw.settings, d.settings), progress: pick(raw.progress, d.progress) });
  if (!same) write(data); return { data, status: same ? 'ok' : 'repaired' };
}
export function write(data) { const ls = store(); if (!ls) return false; try { ls.setItem(KEY, JSON.stringify(clean(data))); return true; } catch (e) { return false; } }
