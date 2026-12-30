import Rich from './Rich.jsx'
import Modal from './Modal.jsx'
import Sprite from '../pixel/Sprite.jsx'
import { badges } from '../content/chapters.js'
import { avatarOf } from '../pixel/avatars.js'
import { levelOf } from '../engine/progress.js'

const BITS = Array.from({ length: 44 }, (_, i) => {
  const a = (i / 44) * Math.PI * 2, r = 120 + ((i * 53) % 170)
  return { '--x': `${Math.cos(a) * r}px`, '--y': `${Math.sin(a) * r}px`, background: ['#22c55e', '#a855f7', '#eab308', '#f1f5f9'][i % 4] }
})

export default function RewardDialog({ reward, lesson, chapter, hasNext, xp, avatar, onNext, onHome }) {
  return (
    <Modal label="Görev tamam" onClose={onHome} className="late text-center">
      {BITS.map((style, i) => <span key={i} className="bit" style={style} />)}
      <div className="mb-3 grid place-items-center"><Sprite name={avatarOf(avatar).sprite} size={5} /></div>
      <h2 className="text-[18px] text-white">{lesson.boss ? `${lesson.boss} yenildi!` : 'Görev tamam!'}</h2>
      <p className="xp my-5 font-pixel text-[36px] text-gold sm:text-[46px]">{reward.gained ? `+${reward.gained} XP` : 'Tekrar!'}</p>
      {!reward.gained && <p className="mb-3 text-ash">Bu görevin XP’sini daha önce almıştın ama günlük serin güvende.</p>}
      {reward.levelUp && <p className="mb-3 font-pixel text-[13px] text-neon">Seviye {levelOf(xp).level} oldun!</p>}
      {reward.earned.map((id) => (
        <div key={id} className="mx-auto mb-3 flex max-w-[360px] items-center gap-4 bg-slab p-3 text-left">
          <span className="grid h-14 w-14 shrink-0 place-items-center bg-void"><Sprite name={badges[id].icon} size={4} /></span>
          <span><span className="block text-ash">Yeni rozet</span><span className="font-pixel text-[12px]">{badges[id].name}</span></span>
        </div>
      ))}
      {reward.chapterDone && <p className="mb-3 text-neon">{chapter.won}</p>}
      <p className="mx-auto mb-5 max-w-[44ch]"><Rich>{lesson.learned}</Rich></p>
      <div className="flex flex-wrap justify-center gap-3">
        {hasNext && <button autoFocus className="btn" onClick={onNext}>Sonraki görev</button>}
        <button autoFocus={!hasNext} className={`btn ${hasNext ? 'quiet' : ''}`} onClick={onHome}>Haritaya dön</button>
      </div>
    </Modal>
  )
}
