import { useState } from 'react'
import Modal from './Modal.jsx'
import CharacterForm from './CharacterForm.jsx'
import Sprite from '../pixel/Sprite.jsx'
import { avatarOf } from '../pixel/avatars.js'
import { badges } from '../content/chapters.js'
import { levelOf } from '../engine/progress.js'
import { nameError } from '../engine/profiles.js'

export default function ProfileDialog({ store, me, onClose, onEdit, onLeave, onReset }) {
  const [editing, setEditing] = useState(false)
  const [sure, setSure] = useState(false)
  const p = me.progress, { level } = levelOf(p.xp)
  if (editing) return (
    <Modal label="Karakteri düzenle" onClose={() => setEditing(false)} wide>
      <h2 className="mb-5 text-[16px] text-gold">Karakteri düzenle</h2>
      <CharacterForm start={me} check={(n) => nameError(store, n, me.id)} submitLabel="Kaydet" onSubmit={(name, avatar) => { onEdit({ name: name.trim(), avatar }); setEditing(false) }} onCancel={() => setEditing(false)} cancelLabel="Vazgeç" />
    </Modal>
  )
  return (
    <Modal key="card" label="Profil" onClose={onClose} wide>
      <div className="flex flex-wrap items-center gap-6">
        <div className="pedestal"><Sprite name={avatarOf(me.avatar).sprite} size={6} /></div>
        <div className="flex-1 basis-56">
          <h2 className="text-[16px] break-all text-gold sm:text-[18px]">{me.name}</h2>
          <p className="text-ash">{avatarOf(me.avatar).name}</p>
          <dl className="mt-2 grid grid-cols-2 gap-x-5">
            {[['Seviye', level], ['Toplam XP', p.xp], ['Günlük seri', p.streak], ['Biten görev', p.done.length]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-ash">{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </div>
      </div>
      <div className="my-5 flex flex-wrap gap-2">
        <button className="btn" onClick={() => setEditing(true)}>Karakteri düzenle</button>
        <button className="btn quiet" onClick={onLeave}>Profil değiştir</button>
        <button className="btn quiet" onClick={onClose}>Kapat</button>
      </div>
      <h3 className="mb-3 text-[13px]">Rozetler ({p.badges.length} / {Object.keys(badges).length})</h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {Object.entries(badges).map(([id, b]) => {
          const has = p.badges.includes(id)
          return (
            <li key={id} className="flex items-center gap-3 bg-slab p-2">
              <span className="grid h-12 w-12 shrink-0 place-items-center bg-void"><Sprite name={b.icon} size={3} className={has ? '' : 'opacity-25 grayscale'} /></span>
              <span><span className={`block font-pixel text-[11px] leading-relaxed ${has ? 'text-gold' : 'text-ash'}`}>{b.name}</span><span className="block text-[19px] leading-tight text-ash">{has ? 'Kazandın' : b.how}</span></span>
            </li>
          )
        })}
      </ul>
      <button className="mt-4 min-h-11 text-ash underline underline-offset-4 hover:text-white" onClick={() => (sure ? onReset() : setSure(true))}>{sure ? 'Emin misin? Evet, bu karakterin ilerlemesini sil' : 'İlerlemeyi sıfırla'}</button>
    </Modal>
  )
}
