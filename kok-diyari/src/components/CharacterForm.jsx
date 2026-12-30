import { useState } from 'react'
import Sprite from '../pixel/Sprite.jsx'
import { avatarOf, avatars } from '../pixel/avatars.js'

// Yeni karakter ve düzenleme için ortak form
export default function CharacterForm({ start, check, submitLabel, onSubmit, onCancel, cancelLabel }) {
  const [name, setName] = useState(start?.name ?? '')
  const [avatar, setAvatar] = useState(start?.avatar ?? avatars[0].id)
  const [error, setError] = useState(null)
  const chosen = avatarOf(avatar)

  const submit = (e) => {
    e.preventDefault()
    const bad = check(name)
    setError(bad)
    if (!bad) onSubmit(name, avatar)
  }
  return (
    <form onSubmit={submit} className="grid gap-6 sm:grid-cols-[200px_minmax(0,1fr)]">
      <div className="flex items-center gap-5 sm:flex-col sm:gap-0">
        <div className="pedestal shrink-0"><Sprite key={avatar} name={chosen.sprite} size={8} className="item max-sm:h-24 max-sm:w-24" /></div>
        <p className="sm:mt-4 sm:text-center"><span className="block font-pixel text-[12px] leading-relaxed break-all text-gold">{name.trim() || 'Adsız çırak'}</span><span className="text-ash">{chosen.name}</span></p>
      </div>
      <div className="grid gap-5">
        <div>
          <label htmlFor="nick" className="mb-2 block">Hacker takma adın</label>
          <input id="nick" autoFocus value={name} maxLength={16} onChange={(e) => { setName(e.target.value); setError(null) }} aria-invalid={!!error} aria-describedby="nick-error"
            placeholder="Örnek: gece_kusu" autoComplete="off" spellCheck={false} className="w-full border-4 border-edge bg-void px-3 py-2 text-[24px] placeholder:text-[#7d8bb0] focus:border-gold focus:outline-none" />
          <p id="nick-error" role="alert" className="text-[#fca5a5]">{error}</p>
        </div>
        <fieldset>
          <legend className="mb-2">Karakterin</legend>
          <div className="grid grid-cols-4 gap-2">
            {avatars.map((a) => (
              <label key={a.id} title={a.name} className="avatar">
                <input type="radio" name="avatar" value={a.id} checked={a.id === avatar} onChange={() => setAvatar(a.id)} className="sr-only" aria-label={a.name} />
                <Sprite name={a.sprite} size={3.5} className="h-auto max-w-full" />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <button className="btn">{submitLabel}</button>
          {onCancel && <button type="button" className="btn quiet" onClick={onCancel}>{cancelLabel}</button>}
        </div>
      </div>
    </form>
  )
}
