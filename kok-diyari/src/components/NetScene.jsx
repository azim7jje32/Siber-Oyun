import Sprite from '../pixel/Sprite.jsx'
import { avatarOf } from '../pixel/avatars.js'

// Ağ Ormanı sahnesi: her makine bir fener. Keşfettikçe yanar, komut gönderdikçe paket uçar.
export default function NetScene({ shell, avatar, onPick, children, crowded, theme }) {
  const { net, known = {}, pulse, fw } = shell
  const hosts = Object.entries(net.hosts)
  const me = known[net.ip]
  const left = 24, right = crowded ? 48 : 84
  const x = (i) => (hosts.length === 1 ? (left + right) / 2 : left + ((right - left) * i) / (hosts.length - 1))
  const to = pulse ? hosts.findIndex(([ip]) => ip === pulse.ip) : -1

  const Ports = ({ list }) => list?.length ? <span className="flex flex-wrap justify-center gap-0.5">{list.map((p) => <span key={p} className="bg-gold px-1 text-[16px] leading-tight text-[#1f1602]">{p}</span>)}</span> : null

  return (
    <div className={`${theme === 'zindan' ? 'dungeon' : 'forest'} relative h-[184px] shrink-0 overflow-hidden`}>
      {hosts.length > 0 && <div className="wire" style={{ right: `${100 - (hosts.length ? x(hosts.length - 1) : left)}%` }} />}
      {to >= 0 && <span key={pulse.n} className="packet" style={{ '--to': `${x(to)}%` }} />}
      {fw?.on && <div className="fence" aria-label="Güvenlik duvarı açık" role="img" />}

      <div className="netnode" style={{ left: '8%' }}>
        <Ports list={me?.ports} />
        <Sprite name={avatarOf(avatar).sprite} size={3} />
        <span className="bg-void px-1 text-center text-[16px] leading-tight sm:text-[19px]">Sen{me?.up && <span className="block text-[#86efac]">{net.ip}</span>}</span>
      </div>
      <ul>
        {hosts.map(([ip, h], i) => {
          const k = known[ip], seen = k || h.shown
          return (
            <li key={ip} className="netnode" style={{ left: `${x(i)}%` }}>
              <Ports list={k?.ports} />
              <button disabled={!seen} onClick={() => onPick(ip)} title={seen ? 'Adresini terminale yaz' : 'Henüz keşfedilmedi'} className="grid justify-items-center gap-1">
                <Sprite name={k?.up === false ? 'lanternDead' : k?.up || k?.name ? 'lantern' : 'lanternOff'} size={4} className={k?.up ? 'drop-shadow-[0_0_12px_#eab308]' : ''} />
                <span className="bg-void px-1 text-[16px] leading-tight whitespace-nowrap sm:text-[19px]">
                  {h.label && <span className="block">{h.label}</span>}
                  {k?.name && h.name && <span title={h.name} className="block text-[#d8b4fe] max-sm:hidden">{h.name.length > 19 ? '…' + h.name.slice(-18) : h.name}</span>}
                  <span className={`block ${k?.up === false ? 'text-[#fca5a5]' : 'text-[#86efac]'}`}>{seen ? ip : '?'}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {children}
    </div>
  )
}
