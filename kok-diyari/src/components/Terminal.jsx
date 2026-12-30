import { useEffect, useRef } from 'react'
import { complete, pretty } from '../engine/shell.js'

const Prompt = ({ cwd }) => <span className="shrink-0 whitespace-nowrap"><span className="max-sm:hidden text-[#86efac]">cirak@kök</span><span className="max-sm:hidden">:</span><span className="text-[#c99bfb]">{pretty(cwd)}</span>$&nbsp;</span>

const STYLE = { err: 'text-[#fca5a5]', tip: 'text-[#fde68a]', good: 'text-neon', text: '' }

export default function Terminal({ shell, lines, value, setValue, history, onRun, onPrint, inputRef, chips, disabled }) {
  const box = useRef(null), at = useRef(null)
  useEffect(() => { box.current.scrollTop = box.current.scrollHeight }, [lines])

  const submit = (e) => { e.preventDefault(); at.current = null; onRun(value) }
  const onKey = (e) => {
    if (e.key === 'Tab' && !e.shiftKey && value.trim()) {
      e.preventDefault()
      const r = complete(shell, value)
      setValue(r.line)
      if (r.options.length > 1) onPrint([{ kind: 'text', text: r.options.join('   ') }])
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const i = Math.max(0, Math.min(history.length, (at.current ?? history.length) + (e.key === 'ArrowUp' ? -1 : 1)))
      at.current = i
      setValue(history[i] ?? '')
    } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); onRun('clear') }
  }
  const chip = (c) => {
    setValue(c)
    inputRef.current?.focus()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#050911]">
      <div ref={box} className="term min-h-[230px] flex-1 overflow-y-auto p-4 max-lg:max-h-[46dvh]" onClick={() => !String(getSelection()) && inputRef.current?.focus()}>
        <div role="log" aria-live="polite">
          {lines.map((l, i) => l.kind === 'cmd'
            ? <p key={i} className="flex"><Prompt cwd={l.cwd} /><span className="break-all">{l.text}</span></p>
            : l.kind === 'ls'
              ? <p key={i} className="flex flex-wrap gap-x-6">{l.items.map((f) => <span key={f.name} className={f.name.startsWith('.') && f.name.length > 2 ? 'text-[#d8b4fe]' : f.dir ? 'text-[#93c5fd]' : ''}>{f.name}{f.dir && f.name[0] !== '.' ? '/' : ''}</span>)}</p>
              : <p key={i} className={`min-h-[1.25em] whitespace-pre-wrap break-words ${STYLE[l.kind]}`}>{l.mark ? <>{l.text.slice(0, l.text.indexOf(l.mark))}<mark className="bg-gold text-[#1f1602]">{l.mark}</mark>{l.text.slice(l.text.indexOf(l.mark) + l.mark.length)}</> : l.text || ' '}</p>)}
        </div>
        <form onSubmit={submit} className="flex">
          <Prompt cwd={shell.cwd} />
          <input ref={inputRef} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} disabled={disabled} aria-label="Komut yaz"
            className="caret flex-1 border-0 bg-transparent p-0 outline-none" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="go" />
          <button className="sr-only" tabIndex={-1}>Çalıştır</button>
        </form>
      </div>
      <div className="flex items-center gap-2 border-t-4 border-edge p-2 lg:hidden">
        <div className="flex flex-1 gap-2 overflow-x-auto">{chips.map((c) => <button key={c} onClick={() => chip(c)} className="min-h-11 shrink-0 bg-slab px-3 whitespace-nowrap">{c}</button>)}</div>
        <button onClick={() => onRun(value)} className="min-h-11 shrink-0 bg-neon px-4 text-[#04130a]">Çalıştır</button>
      </div>
    </div>
  )
}
