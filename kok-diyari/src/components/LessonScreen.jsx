import { useEffect, useRef, useState } from 'react'
import Sprite from '../pixel/Sprite.jsx'
import Rich from './Rich.jsx'
import Guide from './Guide.jsx'
import Boss from './Boss.jsx'
import NetScene from './NetScene.jsx'
import Room from './Room.jsx'
import Terminal from './Terminal.jsx'
import { lessonShell } from '../content/chapters.js'
import { run } from '../engine/shell.js'
import { play } from '../engine/sound.js'

const WELCOME = [{ kind: 'tip', text: 'Komutunu yaz, Enter’a bas. Yanlış yazmak serbest, can gitmez.' }]

export default function LessonScreen({ lesson, index, total, p, avatar, onFinish, onHint, onHome, onRestart, onRead }) {
  const [shell, setShell] = useState(() => lessonShell(lesson))
  const [lines, setLines] = useState(WELCOME)
  const [history, setHistory] = useState([])
  const [value, setValue] = useState('')
  const [done, setDone] = useState([])
  const unlocked = p.read.includes(lesson.id) // rehber okunmadan terminal açılmaz
  const [tab, setTab] = useState(unlocked ? 'gorev' : 'rehber')
  const input = useRef(null), panel = useRef(null)
  useEffect(() => { panel.current.scrollTop = 0 }, [tab])
  const finished = done.length === lesson.steps.length
  const current = finished ? -1 : lesson.steps.findIndex((_, i) => !done.includes(i))
  const opened = p.hints[lesson.id] ?? 0

  useEffect(() => { if (unlocked && matchMedia('(pointer: fine)').matches) input.current?.focus() }, [unlocked])

  const broken = lesson.broken?.(shell)

  const print = (more) => setLines((l) => [...l, ...more])

  // Olayları derse ilet: anahtar gibi etkileri uygula, görevleri işaretle.
  const handle = (events, next, out) => {
    const marks = new Set(done)
    for (const e of events) {
      const fx = lesson.effect?.(e, next)
      if (fx) { next = { ...next, keys: [...next.keys, fx.key] }; out.push({ kind: 'good', text: fx.say }) }
      lesson.steps.forEach((s, i) => s.on(e, next) && marks.add(i))
    }
    if (events.some((e) => e.type === 'flag')) lesson.steps.forEach((_, i) => marks.add(i))
    const spoiled = lesson.broken?.(next)
    if (spoiled) {
      if (!broken) out.push({ kind: 'err', text: `${spoiled} Düzeltemezsen Baştan başla düğmesini kullan.` })
      setShell(next)
      return
    }
    const win = marks.size === lesson.steps.length
    if (marks.size > done.length) {
      if (!win) play('step', p.sound)
      setDone([...marks])
    } else if (!events.length && out.some((o) => o.kind === 'err')) play('error', p.sound)
    setShell(next)
    if (win) { input.current?.blur(); play('win', p.sound); onFinish() }
  }

  const onRun = (line) => {
    if (finished || !unlocked) return
    const typed = line.trim()
    setValue('')
    if (typed) setHistory((h) => [...h, typed])
    const isFlag = lesson.flag && typed.replace(/^echo /, '').toLowerCase() === lesson.flag.toLowerCase()
    const r = isFlag
      ? { state: shell, out: [{ kind: 'good', text: lesson.flag.startsWith('FLAG') ? 'Bayrak doğru!' : 'Doğru cevap!' }], events: [{ type: 'flag' }] }
      : lesson.flag && /^flag\{/i.test(typed)
        ? { state: shell, out: [{ kind: 'tip', text: 'Bu bayrak doğru değil. Defterdeki yazıyla harf harf karşılaştır.' }], events: [] }
        : lesson.flag && /^[\d.]+$/.test(typed)
          ? { state: shell, out: [{ kind: 'tip', text: 'Cevap bu değil. Ekrandaki çıktıya bir daha bak.' }], events: [] }
          : run(shell, line)
    const cleared = r.out.some((o) => o.kind === 'clear')
    const out = [...r.out]
    handle(r.events, r.state, out)
    if (cleared) setLines([])
    else print([{ kind: 'cmd', cwd: shell.cwd, text: line }, ...out])
  }

  const onPick = (name) => {
    if (finished || !unlocked) return
    setValue((v) => (v && !/[\s/]$/.test(v) ? `${v} ${name}` : v + name))
    input.current?.focus()
    handle([{ type: 'click', name }], shell, [])
  }

  const left = lesson.steps.length - done.length
  const scene = { shell, onPick, wall: lesson.wall, theme: lesson.scene, crowded: !!lesson.boss, children: lesson.boss && <Boss name={lesson.boss} sprite={lesson.bossSprite} hp={left} maxHp={lesson.steps.length} /> }

  return (
    <main className="mx-auto grid max-w-[1320px] gap-4 p-3 lg:h-[calc(100dvh-72px)] lg:min-h-[560px] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <section ref={panel} className="px flex flex-col gap-5 overflow-y-auto bg-slab p-5 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <button onClick={onHome} className="min-h-11 text-ash underline underline-offset-4 hover:text-white">Haritaya dön</button>
          <span className="text-ash">Görev {index + 1} / {total}</span>
        </div>
        <h1 className="text-[17px] text-gold sm:text-[20px]">{lesson.title}</h1>
        <div role="tablist" aria-label="Görev paneli" className="flex gap-2 border-b-4 border-edge">
          {[['rehber', 'Siber Rehber', 'book'], ['gorev', 'Görev', unlocked ? 'scroll' : 'lock']].map(([id, name, icon]) => (
            <button key={id} role="tab" aria-selected={tab === id} disabled={id === 'gorev' && !unlocked} title={id === 'gorev' && !unlocked ? 'Önce rehber kartlarını oku' : undefined} onClick={() => setTab(id)}
              className={`flex min-h-12 flex-1 items-center justify-center gap-3 px-2 ${tab === id ? 'bg-edge text-white' : 'bg-[#141c36] text-ash enabled:hover:text-white'}`}><Sprite name={icon} size={2} /> {name}</button>
          ))}
        </div>

        {tab === 'rehber' ? <Guide lesson={lesson} first={!unlocked} onDone={() => { if (!unlocked) { play('open', p.sound); onRead() } setTab('gorev'); scrollTo(0, 0); if (unlocked) input.current?.focus() }} /> : <>
        <p className="text-[24px]"><Rich>{lesson.story}</Rich></p>

        <div>
          <h2 className="mb-3 text-[13px]">Görevin</h2>
          <ol className="grid gap-2">
            {lesson.steps.map((s, i) => {
              const ok = finished || done.includes(i)
              return (
                <li key={i} aria-current={i === current ? 'step' : undefined} className={`flex items-start gap-3 px-3 py-2 ${i === current ? 'bg-[#0b1226] shadow-[inset_0_0_0_4px_#eab308]' : 'bg-[#141c36]'} ${ok ? 'text-[#86efac]' : i === current ? '' : 'text-ash'}`}>
                  <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center bg-void ring-2 ring-edge">{ok && <Sprite name="check" size={2} label="Tamam" />}</span>
                  <span><Rich>{s.text}</Rich></span>
                </li>
              )
            })}
          </ol>
        </div>

        {broken && <p role="alert" className="border-4 border-[#ef4444] px-3 py-2">{broken} Düzeltemezsen “Baştan başla”.</p>}
        <div className="mt-auto grid gap-3">
          {lesson.hints.slice(0, opened).map((h, i) => <p key={i} className="border-4 border-dashed border-mage px-3 py-2"><Rich>{h}</Rich></p>)}
          <div className="flex flex-wrap items-center gap-3">
            {opened < lesson.hints.length && (
              <button className="btn quiet flex items-center gap-3 disabled:opacity-60" disabled={p.hearts < 1 || finished} onClick={() => { play('open', p.sound); onHint() }}>
                İpucu <span className="flex items-center gap-1.5">-1 <Sprite name="heart" size={2} label="can" /></span>
              </button>
            )}
            <button className="min-h-11 px-2 text-ash underline underline-offset-4 hover:text-white" onClick={onRestart}>Baştan başla</button>
          </div>
          {p.hearts < 1 && opened < lesson.hints.length && <p className="text-ash">Canın bitti. Yarın dolar; terminale <code>help</code> yazmak ise hep bedava.</p>}
        </div>
        </>}
      </section>

      <section className={`px relative flex min-h-0 flex-col ${unlocked ? '' : 'max-lg:hidden'}`} aria-label="Terminal">
        {lesson.net ? <NetScene {...scene} avatar={avatar} /> : <Room {...scene} />}
        <Terminal {...{ shell, lines, value, setValue, history, onRun }} onPrint={print} inputRef={input} chips={lesson.chips} disabled={finished || !unlocked} />
        {!unlocked && <div className="absolute inset-0 grid place-content-center justify-items-center gap-5 bg-[rgb(5_9_17/0.94)]"><Sprite name="lock" size={9} /><p className="max-w-[30ch] text-center text-ash">Terminal kilitli. Siber Rehber kartlarını okuyunca açılacak.</p></div>}
      </section>
    </main>
  )
}
