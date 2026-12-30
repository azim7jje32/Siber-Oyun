import Sprite from '../pixel/Sprite.jsx'
import { entries, HOME, pretty } from '../engine/shell.js'

// Bulunulan klasörün oda olarak görünümü. ls ışığı yakar, ls -a halıyı kaldırır.
const WALLS = { kasa: '#4d4526', siginak: '#2f4a3a', indirilenler: '#50303a', kule: '#34406a', '.gecit': '#2a2a4a', degirmen: '#5a4526', mahzen: '#2c3b52' }

const icon = (f) => f.dir ? (f.locked ? 'doorLocked' : 'door')
  : /\.(enc|gpg)$/.test(f.name) ? 'lockbox' : /\.eml$/.test(f.name) ? 'mail' : /\.pub$/.test(f.name) ? 'key' : /\.(sha256|asc|ozet)$/.test(f.name) ? 'seal' : f.name.startsWith('.') ? 'secret' : 'scroll'

export default function Room({ shell, onPick, children, crowded, wall }) {
  const seen = shell.seen[shell.cwd]
  const list = seen ? entries(shell, shell.cwd, seen === 'all') : []
  return (
    <div className={`room h-[184px] shrink-0 ${seen ? 'lit' : ''} ${seen === 'all' ? 'lifted' : ''}`} style={{ '--wall': WALLS[shell.cwd.split('/').pop()] ?? wall ?? '#453056' }}>
      <span className="torch left-6" /><span className="torch right-6" />
      <div className="floor"><div className="rug" /></div>
      <ul key={shell.cwd} className={`absolute ${crowded ? 'left-2 right-32 sm:right-40' : 'inset-x-2 sm:inset-x-10'} bottom-3 flex items-end justify-center gap-2 sm:gap-6`}>
        {list.slice(0, crowded ? 3 : 5).map((f) => {
          const hidden = f.name.startsWith('.')
          return (
            <li key={f.name} className="item">
              <button onClick={() => onPick(f.name)} className="flex flex-col items-center gap-1.5" title="Adını terminale yaz">
                <Sprite name={icon(f)} size={f.dir ? 6 : 4.5} className={hidden ? 'drop-shadow-[0_0_12px_#a855f7]' : ''} />
                <span className={`bg-void px-1 text-[17px] sm:px-1.5 sm:text-[20px] leading-tight max-w-[5.2em] truncate sm:max-w-[9em] ${hidden ? 'text-[#d8b4fe]' : ''}`}>{f.name}</span>
              </button>
            </li>
          )
        })}
        {list.length > (crowded ? 3 : 5) && <li className="bg-void px-2">+{list.length - (crowded ? 3 : 5)}</li>}
      </ul>
      <div className="dark grid place-items-center"><p className="px-6 text-center text-ash">Burası zifiri karanlık. Etrafı görmek için ışığı yak.</p></div>
      <p className="absolute top-2 left-12 bg-void px-3 text-[20px]"><span className="sr-only">Bulunduğun yer: </span>{shell.cwd === HOME ? '~ (evin)' : pretty(shell.cwd)}</p>
      {children}
    </div>
  )
}
