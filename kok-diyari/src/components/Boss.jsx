import Sprite from '../pixel/Sprite.jsx'

// Sahnenin sağ üstündeki boss ve can çubuğu
export default function Boss({ name, sprite, hp, maxHp }) {
  return (
    <div className="absolute top-2 right-12 text-right" role="img" aria-label={`${name}, can ${hp} / ${maxHp}`}>
      <p className="bg-void px-2 text-[20px]">{name}</p>
      <div className="mt-1 flex h-3.5 gap-0.5 bg-void p-0.5">{Array.from({ length: maxHp }, (_, i) => <span key={i} className={`flex-1 ${i < hp ? 'bg-[#ef4444]' : ''}`} />)}</div>
      <div key={hp} className={`mt-2 flex justify-end ${hp < maxHp ? 'hit' : ''} ${hp ? '' : 'opacity-25 grayscale'}`}><Sprite name={sprite} size={4.5} /></div>
    </div>
  )
}
