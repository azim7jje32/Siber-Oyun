// Yerel profiller: { active: id | null, profiles: [{ id, name, avatar, progress }], legacy: v1 kaydı aktarıldı mı }
// Sunucu yoktur; her şey bu tarayıcının localStorage alanında durur.
import { fresh, rollDay } from './progress.js'

const KEY = 'kok-diyari/v2'
const OLD_KEY = 'kok-diyari/v1'
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }

export function loadStore() {
  const saved = read(KEY)
  const profiles = (Array.isArray(saved?.profiles) ? saved.profiles : [])
    .filter((p) => p?.id && p?.name)
    .map((p) => ({ ...p, progress: rollDay({ ...fresh(), ...p.progress }) }))
  const active = profiles.some((p) => p.id === saved?.active) ? saved.active : null
  return { active, profiles, legacy: !!saved?.legacy }
}
export function saveStore(store) {
  try { localStorage.setItem(KEY, JSON.stringify(store)) } catch { /* gizli mod: kayıtsız oyna */ }
}

// Profil sisteminden önce oynanmış ilerleme: ilk karaktere aktarılır.
export const oldProgress = (store) => {
  if (store.legacy) return null
  const old = read(OLD_KEY)
  return old?.xp ? rollDay({ ...fresh(), ...old }) : null
}

const fold = (s) => s.trim().toLocaleLowerCase('tr')
export function nameError(store, name, ownId) {
  const n = name.trim()
  if (n.length < 2) return 'Takma adın en az 2 harf olsun.'
  if (n.length > 16) return 'Takma adın en fazla 16 harf olsun.'
  if (store.profiles.some((p) => p.id !== ownId && fold(p.name) === fold(n))) return 'Bu takma ad bu cihazda alınmış. Başka bir ad dene.'
  return null
}

export function addProfile(store, name, avatar) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  const progress = oldProgress(store) ?? fresh()
  return { active: id, legacy: true, profiles: [...store.profiles, { id, name: name.trim(), avatar, progress }] }
}
export const editProfile = (store, id, change) => ({ ...store, profiles: store.profiles.map((p) => (p.id === id ? { ...p, ...change } : p)) })
export const enter = (store, id) => ({ ...store, active: id })
export const removeProfile = (store, id) => ({ ...store, active: store.active === id ? null : store.active, profiles: store.profiles.filter((p) => p.id !== id) })
