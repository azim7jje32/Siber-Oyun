// `ters tırnak` içindeki komutları kod olarak gösterir
export default function Rich({ children }) {
  return children.split('`').map((t, i) => (i % 2 ? <code key={i}>{t}</code> : t))
}
