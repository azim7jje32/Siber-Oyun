import { useEffect, useRef, useState } from 'react'
import drawMap, { W, H } from '../pixel/drawMap.js'
import { avatarOf } from '../pixel/avatars.js'
import Sprite from '../pixel/Sprite.jsx'
import { chapters, isChapterDone, isChapterOpen, isLessonOpen } from '../content/chapters.js'

export default function MapScreen({ p, avatar, onLesson, onSay }) {
  const canvas = useRef(null), scroller = useRef(null)
  const openCount = chapters.filter((_, i) => isChapterOpen(i, p)).length
  const here = openCount - 1
  // Seçili bölüm: önce bitmemiş açık bölüm, yoksa görevi olan son açık bölüm
  const playable = chapters.filter((c, i) => c.lessons.length && isChapterOpen(i, p))
  const [pickedId, setPickedId] = useState(null)
  const chapter = playable.find((c) => c.id === pickedId) ?? playable.find((c) => !isChapterDone(c, p)) ?? playable.at(-1)
  const count = (c) => c.lessons.filter((l) => p.done.includes(l.id)).length
  const doneCount = count(chapter)
  const next = chapter.lessons.find((l) => !p.done.includes(l.id))
  const quests = useRef(null)

  useEffect(() => { drawMap(canvas.current.getContext('2d'), chapters.map((c) => c.at), openCount) }, [openCount])
  useEffect(() => {
    const s = scroller.current
    s.scrollLeft = (chapters[here].at[0] / W) * s.scrollWidth - s.clientWidth / 2
  }, [here])

  const visit = (c, i) => {
    if (!isChapterOpen(i, p)) return onSay(`${c.name} kilitli. Önce ${chapters[i - 1].name} bölümünü bitir.`)
    if (!c.lessons.length) return onSay(`${c.name} kapısı açıldı! Görevleri çok yakında burada olacak.`)
    setPickedId(c.id)
    quests.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="mx-auto max-w-[1320px] pb-12">
      <h1 className="sr-only">Harita</h1>
      <div ref={scroller} className="overflow-x-auto border-b-4 border-edge lg:border-x-4" tabIndex={-1}>
        <div className="map relative min-w-[940px]">
          <canvas ref={canvas} width={W} height={H} aria-hidden="true" />
          {chapters.map((c, i) => {
            const open = isChapterOpen(i, p), done = isChapterDone(c, p)
            return (
              <button key={c.id} onClick={() => visit(c, i)} className={`stop ${done ? 'done' : open ? 'open' : ''}`} style={{ left: `${(c.at[0] / W) * 100}%`, top: `${(c.at[1] / H) * 100}%` }}>
                <span className="relative">
                  {i === here && <span className="hero"><Sprite name={avatarOf(avatar).sprite} size={3.5} /></span>}
                  <span className="stone">{open ? <Sprite name={done ? 'star' : 'door'} size={3} /> : <Sprite name="lock" size={3.5} />}</span>
                </span>
                <span className="plate">
                  <span className={`block font-pixel text-[11px] leading-relaxed ${open ? 'text-white' : 'text-ash'}`}>{c.name}</span>
                  <span className="block text-[19px] leading-tight text-ash">{open && c.lessons.length && !done ? `${count(c)} / ${c.lessons.length} görev` : c.topic}{!open && <span className="sr-only"> (kilitli)</span>}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <section ref={quests} className="scroll-mt-16 px-4 pt-7" aria-labelledby="quests">
        {playable.length > 1 && (
          <div role="tablist" aria-label="Bölüm" className="mb-6 flex flex-wrap gap-2 border-b-4 border-edge">
            {playable.map((c) => (
              <button key={c.id} role="tab" aria-selected={c === chapter} onClick={() => setPickedId(c.id)} className={`min-h-12 px-4 ${c === chapter ? 'bg-edge text-white' : 'bg-[#141c36] text-ash hover:text-white'}`}>{c.name} {count(c)}/{c.lessons.length}</button>
            ))}
          </div>
        )}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="quests" className="text-[16px] sm:text-[18px]">{chapter.name} görevleri</h2>
            <p className="text-ash">{next ? `${chapter.lessons.length} görevden ${doneCount} tanesi tamam.` : 'Bu bölümün bütün görevleri tamam!'}</p>
          </div>
          {next && <button className="btn" onClick={() => onLesson(next.id)}>{doneCount ? 'Maceraya devam et' : 'Maceraya başla'}</button>}
        </div>
        <ol className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {chapter.lessons.map((l, i) => {
            const done = p.done.includes(l.id), open = isLessonOpen(chapter, i, p)
            return (
              <li key={l.id} className={`flex ${l.boss ? 'md:max-lg:col-span-3' : ''}`}>
                <button disabled={!open} onClick={() => onLesson(l.id)}
                  className={`px flex flex-1 flex-col gap-3 p-3 text-left sm:p-4 ${open ? 'bg-slab enabled:hover:bg-[#243057]' : 'bg-night'}`}
                  style={{ '--c': done ? '#15803d' : l === next ? '#eab308' : l.boss ? '#991b1b' : undefined }}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="grid h-14 w-14 shrink-0 place-items-center bg-void"><Sprite name={done ? 'check' : l.boss ? l.bossSprite : open ? l.guide.icon : 'lock'} size={l.boss && !done ? 3 : 3.6} className={open ? '' : 'opacity-60'} /></span>
                    <span className={`font-pixel text-[15px] ${open ? 'text-gold' : 'text-ash'}`}>{i + 1}</span>
                  </span>
                  <span className={`font-pixel text-[11px] leading-relaxed break-words ${open ? '' : 'text-ash'}`}>{l.title}</span>
                  <span className="mt-auto flex flex-wrap items-center justify-between gap-x-2"><code>{l.command}</code> <span className={done ? 'text-[#86efac]' : 'text-ash'}>{done ? 'Tekrar oyna' : open ? `+${l.xp} XP` : 'Kilitli'}</span></span>
                </button>
              </li>
            )
          })}
        </ol>
      </section>
    </main>
  )
}
