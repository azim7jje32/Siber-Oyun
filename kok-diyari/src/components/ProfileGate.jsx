import { useEffect, useRef, useState } from 'react'
import CharacterForm from './CharacterForm.jsx'
import Sprite from '../pixel/Sprite.jsx'
import drawMap, { W, H } from '../pixel/drawMap.js'
import { avatarOf } from '../pixel/avatars.js'
import { chapters } from '../content/chapters.js'
import { levelOf } from '../engine/progress.js'
import { nameError, oldProgress } from '../engine/profiles.js'

// Etkin profil yokken açılan ekran: karakter oluştur ya da var olana gir
export default function ProfileGate({ store, onCreate, onEnter, onRemove }) {
  const [creating, setCreating] = useState(!store.profiles.length)
  const [sure, setSure] = useState(null)
  const canvas = useRef(null)
  const old = oldProgress(store)
  const making = creating || !store.profiles.length
  useEffect(() => { drawMap(canvas.current.getContext('2d'), chapters.map((c) => c.at), 4) }, [])

  return (
    <main className="relative grid min-h-dvh place-items-center px-3 py-8">
      <canvas ref={canvas} width={W} height={H} className="fixed inset-0 h-full w-full object-cover opacity-45 [image-rendering:pixelated]" aria-hidden="true" />
      <div className="px relative w-[min(800px,100%)] bg-night p-5 sm:p-8" style={{ '--c': '#a855f7' }}>
        <p className="mb-5 flex items-center gap-3 font-pixel text-[13px]"><Sprite name="hero" size={2.5} /> Kök Diyarı</p>
        {making ? (
          <>
            <h1 className="text-[18px] text-gold sm:text-[22px]">Karakterini oluştur</h1>
            <p className="mb-6 text-ash">{old ? `Önceki ilerlemen (${old.xp} XP) bu karaktere aktarılacak.` : 'İlerlemen bu tarayıcıda saklanır; e-posta ve parola gerekmez.'}</p>
            <CharacterForm check={(n) => nameError(store, n)} submitLabel="Diyara gir" onSubmit={onCreate}
              onCancel={store.profiles.length ? () => setCreating(false) : null} cancelLabel="Vazgeç" />
          </>
        ) : (
          <>
            <h1 className="mb-5 text-[18px] text-gold sm:text-[22px]">Kim oynuyor?</h1>
            <ul className="mb-5 grid gap-4 sm:grid-cols-2">
              {store.profiles.map((p) => (
                <li key={p.id} className="px bg-slab">
                  <button onClick={() => onEnter(p.id)} className="flex w-full items-center gap-4 p-3 text-left hover:bg-[#243057]">
                    <span className="grid h-18 w-18 shrink-0 place-items-center bg-void"><Sprite name={avatarOf(p.avatar).sprite} size={4} /></span>
                    <span><span className="block font-pixel text-[12px] leading-relaxed break-all">{p.name}</span><span className="text-ash">Seviye {levelOf(p.progress.xp).level}, {p.progress.done.length} görev tamam</span></span>
                  </button>
                  <button onClick={() => (sure === p.id ? onRemove(p.id) : setSure(p.id))} className="min-h-11 px-3 text-[19px] text-ash underline underline-offset-4 hover:text-white">
                    {sure === p.id ? 'Emin misin? Evet, kalıcı olarak sil' : 'Profili sil'}
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn" onClick={() => { setSure(null); setCreating(true) }}>Yeni karakter</button>
          </>
        )}
      </div>
    </main>
  )
}
