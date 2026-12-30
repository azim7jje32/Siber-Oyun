import { useEffect, useState } from 'react'
import Hud from './components/Hud.jsx'
import MapScreen from './components/MapScreen.jsx'
import LessonScreen from './components/LessonScreen.jsx'
import ProfileGate from './components/ProfileGate.jsx'
import ProfileDialog from './components/ProfileDialog.jsx'
import RewardDialog from './components/RewardDialog.jsx'
import { findLesson, isLessonOpen } from './content/chapters.js'
import { finishLesson, reset, rollDay, spendHint } from './engine/progress.js'
import { addProfile, editProfile, enter, loadStore, removeProfile, saveStore } from './engine/profiles.js'

const PREFIX = '#ders-'
const fromHash = () => (location.hash.startsWith(PREFIX) ? location.hash.slice(PREFIX.length) : null)

export default function App() {
  const [store, setStore] = useState(loadStore)
  const [lessonId, setLessonId] = useState(fromHash)
  const [run, setRun] = useState(0) // dersi baştan başlatmak için
  const [reward, setReward] = useState(null)
  const [showProfile, setShowProfile] = useState(false)
  const [toast, setToast] = useState(null)

  const me = store.profiles.find((x) => x.id === store.active)
  const p = me?.progress
  const setP = (progress) => setStore((s) => editProfile(s, s.active, { progress }))

  useEffect(() => saveStore(store), [store])
  useEffect(() => {
    const nav = () => { setReward(null); setLessonId(fromHash()); scrollTo(0, 0) }
    const wake = () => document.visibilityState === 'visible' && setStore((s) => ({ ...s, profiles: s.profiles.map((x) => ({ ...x, progress: rollDay(x.progress) })) }))
    addEventListener('hashchange', nav)
    document.addEventListener('visibilitychange', wake)
    return () => { removeEventListener('hashchange', nav); document.removeEventListener('visibilitychange', wake) }
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

  const go = (id) => {
    setReward(null); setToast(null); setLessonId(id); scrollTo(0, 0)
    location.hash = id ? PREFIX + id : 'harita'
  }

  if (!me) return (
    <ProfileGate store={store} onRemove={(id) => setStore(removeProfile(store, id))}
      onCreate={(name, avatar) => { setStore(addProfile(store, name, avatar)); go(null) }}
      onEnter={(id) => { setStore(enter(store, id)); go(null) }} />
  )

  const found = lessonId && findLesson(lessonId)
  const active = found && isLessonOpen(found.chapter, found.index, p) ? found : null
  const next = active?.chapter.lessons[active.index + 1]

  const finish = () => {
    const r = finishLesson(p, active.lesson, active.chapter)
    setP(r.next); setReward(r.reward)
  }

  return (
    <>
      <Hud me={me} onHome={() => go(null)} onProfile={() => setShowProfile(true)} onSound={() => setP({ ...p, sound: !p.sound })} />
      {active
        ? <LessonScreen key={`${me.id}-${active.lesson.id}-${run}`} lesson={active.lesson} index={active.index} total={active.chapter.lessons.length} p={p} avatar={me.avatar}
            onFinish={finish} onHome={() => go(null)} onRestart={() => { setReward(null); setRun(run + 1) }}
            onHint={() => setP(spendHint(p, active.lesson.id))} onRead={() => setP({ ...p, read: [...new Set([...p.read, active.lesson.id])] })} />
        : <MapScreen p={p} avatar={me.avatar} onLesson={go} onSay={setToast} />}
      {active && reward && <RewardDialog reward={reward} lesson={active.lesson} chapter={active.chapter} hasNext={!!next} xp={p.xp} avatar={me.avatar} onNext={() => go(next.id)} onHome={() => go(null)} />}
      {showProfile && <ProfileDialog store={store} me={me} onClose={() => setShowProfile(false)} onEdit={(c) => setStore(editProfile(store, me.id, c))}
        onLeave={() => { setShowProfile(false); go(null); setStore(enter(store, null)) }} onReset={() => { setP(reset(p)); setShowProfile(false); go(null) }} />}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-30 flex justify-center">
        {toast && <p key={toast} className="toast px bg-slab px-5 py-3" style={{ '--c': '#eab308' }}>{toast}</p>}
      </div>
    </>
  )
}
