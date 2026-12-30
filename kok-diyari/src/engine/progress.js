// Oyuncu ilerlemesi: saf fonksiyonlar yeni nesne döner. Kayıt profiles.js'te.
export const MAX_HEARTS = 5

export const fresh = () => ({
  xp: 0, done: [], badges: [], hints: {}, read: [], // read: rehberi okunan dersler; hints: dersId -> açılan ipucu sayısı
  hearts: MAX_HEARTS, heartsDay: today(), streak: 0, lastDay: null, sound: true,
})

// Yerel takvim günü (UTC değil)
export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export function dayBefore(day) {
  const [y, m, d] = day.split('-').map(Number)
  return today(new Date(y, m - 1, d - 1))
}

// Gün değişimi: canlar dolar, dün oynanmadıysa seri sıfırlanır.
export function rollDay(p, now = today()) {
  let q = p
  if (q.heartsDay !== now) q = { ...q, hearts: MAX_HEARTS, heartsDay: now }
  if (q.lastDay && q.lastDay !== now && q.lastDay !== dayBefore(now) && q.streak) q = { ...q, streak: 0 }
  return q
}

export const reset = (p) => ({ ...fresh(), sound: p.sound })

// Seviye n -> n+1 için gereken XP: 100, 150, 200, ...
export function levelOf(xp) {
  let level = 1, need = 100, into = xp
  while (into >= need) { into -= need; level++; need += 50 }
  return { level, into, need }
}

export function spendHint(p, lessonId) {
  if (p.hearts < 1) return p
  return { ...p, hearts: p.hearts - 1, hints: { ...p.hints, [lessonId]: (p.hints[lessonId] ?? 0) + 1 } }
}

// Dersi bitirir. Tekrar oynamak seriyi korur ama XP vermez.
export function finishLesson(p0, lesson, chapter, now = today()) {
  const p = rollDay(p0, now)
  const first = !p.done.includes(lesson.id)
  const done = first ? [...p.done, lesson.id] : p.done
  const gained = first ? lesson.xp : 0
  const chapterDone = first && chapter.lessons.every((l) => done.includes(l.id))
  const earned = first ? [lesson.badge] : []
  if (chapterDone && chapter.lessons.every((l) => !p.hints[l.id])) earned.push(chapter.cleanBadge)
  const next = {
    ...p, done,
    xp: p.xp + gained,
    hearts: first ? Math.min(MAX_HEARTS, p.hearts + 1) : p.hearts,
    badges: [...new Set([...p.badges, ...earned])],
    streak: p.lastDay === now ? p.streak : p.lastDay === dayBefore(now) ? p.streak + 1 : 1,
    lastDay: now,
  }
  return { next, reward: { gained, earned, chapterDone, levelUp: levelOf(next.xp).level > levelOf(p.xp).level } }
}
