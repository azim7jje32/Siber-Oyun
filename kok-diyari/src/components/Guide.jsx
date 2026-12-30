import { useState } from 'react'
import Sprite from '../pixel/Sprite.jsx'
import Rich from './Rich.jsx'
import { lessonShell } from '../content/chapters.js'
import { pretty, run } from '../engine/shell.js'

const COLOR = { komut: 'bg-neon text-[#04130a]', bayrak: 'bg-mage text-white', hedef: 'bg-gold text-[#1f1602]' }

// Komutun parçaları: isteğe bağlı olanlar açılıp kapanır, örnek çıktı gerçek kabukta yeniden çalışır.
function Anatomy({ guide }) {
  const [on, setOn] = useState(() => guide.parts.map((p) => !p.opt || !!p.on))
  const toggle = (i) => setOn(on.map((v, k) => (k === i ? !v : v)))
  const command = guide.parts.filter((_, i) => on[i]).map((p) => p.t).join(' ')
  let shell = lessonShell({ home: guide.demo, net: guide.net, gpg: guide.gpg, kit: 'kripto' })
  const demo = [command, ...(guide.then ?? [])].map((cmd) => {
    const cwd = shell.cwd, r = run(shell, cmd)
    shell = r.state
    return { cmd, cwd, out: r.out }
  })
  return (
    <>
      <ul className="grid gap-2">
        {guide.parts.map((p, i) => {
          const inner = (
            <>
              <span className={`max-w-full px-2 py-0.5 text-[24px] leading-tight break-words ${on[i] ? COLOR[p.kind] : 'bg-void text-ash'}`}>{p.t}</span>
              <span className="flex-1 basis-40 text-left"><Rich>{p.d}</Rich></span>
              {p.opt && <span className={`switch ${on[i] ? 'on' : ''}`} aria-hidden="true" />}
            </>
          )
          const cls = 'flex w-full flex-wrap items-center gap-x-3 gap-y-1 bg-[#141c36] px-3 py-2'
          return <li key={i}>{p.opt ? <button type="button" aria-pressed={on[i]} onClick={() => toggle(i)} className={`${cls} hover:bg-[#0b1226]`}>{inner}</button> : <div className={cls}>{inner}</div>}</li>
        })}
      </ul>
      {guide.parts.some((p) => p.opt) && <p className="mt-2 text-ash">Anahtarı açıp kapat, çıktının nasıl değiştiğine bak.</p>}
      <div className="mt-3 bg-[#050911] p-3 text-[20px] leading-tight" aria-live="polite">
        {demo.map((d, i) => (
          <div key={i}>
            <p><span className="text-[#c99bfb]">{pretty(d.cwd)}</span>$ {d.cmd}</p>
            {d.out.map((o, k) => o.kind === 'ls'
              ? <p key={k} className="flex flex-wrap gap-x-5">{o.items.map((f) => <span key={f.name} className={f.name.startsWith('.') ? 'text-[#d8b4fe]' : f.dir ? 'text-[#93c5fd]' : ''}>{f.name}</span>)}</p>
              : <p key={k} className={`break-words whitespace-pre-wrap ${{ good: 'text-neon', tip: 'text-[#fde68a]' }[o.kind] ?? ''}`}>{o.text}</p>)}
          </div>
        ))}
      </div>
      {guide.note && <p className="mt-3"><Rich>{guide.note}</Rich></p>}
    </>
  )
}

export default function Guide({ lesson, first, onDone }) {
  const [at, setAt] = useState(0)
  const g = lesson.guide
  const cards = [
    { title: 'Ne işe yarar?', body: <><p className="my-3 bg-void py-7 text-center font-pixel text-[20px] text-neon sm:text-[26px]">{lesson.command}</p><p className="text-[25px]"><Rich>{g.what}</Rich></p></> },
    { title: 'Gerçek hayatta', body: <><div className="my-3 grid place-items-center bg-void py-5"><Sprite name={g.icon} size={7} /></div><p className="text-[25px]"><Rich>{g.life}</Rich></p></> },
    { title: 'Komutun anatomisi', body: <div className="mt-3"><Anatomy guide={g} /></div> },
  ]
  const last = at === cards.length - 1
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex gap-2" role="img" aria-label={`Kart ${at + 1} / ${cards.length}`}>{cards.map((_, i) => <span key={i} className={`h-2.5 flex-1 ${i <= at ? 'bg-mage' : 'bg-void'}`} />)}</div>
      <div key={at} className="card flex-1"><h2 className="text-[14px] text-gold sm:text-[16px]">{cards[at].title}</h2>{cards[at].body}</div>
      <div className="flex flex-wrap justify-between gap-2">
        <button className="btn quiet disabled:invisible" disabled={!at} onClick={() => setAt(at - 1)}>Geri</button>
        <button className="btn" onClick={() => (last ? onDone() : setAt(at + 1))}>{!last ? 'İleri' : first ? 'Anladım, Göreve Geç' : 'Göreve dön'}</button>
      </div>
    </div>
  )
}
