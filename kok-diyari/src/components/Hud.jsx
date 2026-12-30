import Sprite from '../pixel/Sprite.jsx'
import { avatarOf } from '../pixel/avatars.js'
import { badges } from '../content/chapters.js'
import { levelOf, MAX_HEARTS } from '../engine/progress.js'

export default function Hud({ me, onHome, onProfile, onSound }) {
  const p = me.progress
  const { level, into, need } = levelOf(p.xp)
  return (
    <header className="z-20 border-b-4 border-edge bg-night xl:sticky xl:top-0">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 xl:gap-x-5 xl:px-4">
        <button onClick={onHome} className="mr-auto flex min-h-12 items-center gap-3 font-pixel text-[11px] whitespace-nowrap sm:text-[14px]" aria-label="Kök Diyarı, haritaya dön">
          <Sprite name="hero" size={2.5} className="max-sm:hidden" /> <span>Kök Diyarı</span>
        </button>

        <div className="order-1 flex flex-1 basis-28 items-center gap-3 xl:order-none xl:flex-none">
          <span className="font-pixel text-[11px] whitespace-nowrap text-gold xl:text-[12px]"><span className="max-sm:hidden">Seviye</span><span className="sm:hidden">Sv</span> {level}</span>
          <div className="relative h-6 flex-1 bg-void ring-4 ring-edge xl:w-44 xl:flex-none" role="progressbar" aria-label="Deneyim puanı" aria-valuenow={into} aria-valuemin={0} aria-valuemax={need}>
            <div className="h-full bg-mage transition-[width] duration-700" style={{ width: `${(into / need) * 100}%` }} />
            <span className="absolute inset-0 grid place-items-center text-[20px] leading-none whitespace-nowrap">{into} / {need} XP</span>
          </div>
        </div>

        <div className="order-1 flex items-center gap-2 xl:order-none" title="Günlük seri: her gün bir görev bitir" role="img" aria-label={`Günlük seri: ${p.streak} gün`}>
          <Sprite name="flame" size={2.2} className={p.streak ? '' : 'opacity-40 grayscale'} /> <span className="font-pixel text-[12px]">{p.streak}</span>
        </div>
        <div className="order-1 flex gap-0.5 sm:gap-1 xl:order-none" role="img" title="Can: her ipucu bir can harcar, canlar her gün dolar" aria-label={`Can: ${p.hearts} / ${MAX_HEARTS}`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => <Sprite key={i} name={i < p.hearts ? 'heart' : 'heartOff'} size={1.6} />)}
        </div>
        <button onClick={onProfile} className="hidden min-h-11 items-center gap-1.5 px-1 xl:flex" aria-label={`Rozetler: ${p.badges.length} / ${Object.keys(badges).length}`}>
          {[0, 1, 2].map((i) => {
            const b = badges[p.badges.slice(-3)[i]]
            return <span key={i} title={b?.name} className="grid h-8 w-8 place-items-center bg-void ring-2 ring-edge">{b ? <Sprite name={b.icon} size={2} /> : <Sprite name="star" size={2} className="opacity-25 grayscale" />}</span>
          })}
          <span className="ml-1 text-ash">{p.badges.length}/{Object.keys(badges).length}</span>
        </button>
        <button onClick={onSound} className="order-1 grid h-11 w-9 place-items-center xl:order-none" aria-label={p.sound ? 'Sesi kapat' : 'Sesi aç'}><Sprite name={p.sound ? 'sound' : 'mute'} size={2.2} /></button>
        <button onClick={onProfile} className="flex min-h-12 items-center gap-2 bg-slab pr-3 hover:bg-[#243057]" aria-label={`Profil: ${me.name}`}>
          <span className="grid h-12 w-12 place-items-center bg-void"><Sprite name={avatarOf(me.avatar).sprite} size={2.6} /></span>
          <span className="max-w-[9.5rem] truncate">{me.name}</span>
        </button>
      </div>
    </header>
  )
}
