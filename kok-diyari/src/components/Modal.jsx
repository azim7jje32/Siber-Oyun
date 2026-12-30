import { useEffect, useRef } from 'react'

export default function Modal({ onClose, label, wide, className = '', children }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose() }}
      className={`relative ${wide ? 'w-[min(780px,calc(100vw-16px))]' : 'w-[min(560px,calc(100vw-16px))]'} max-h-[calc(100dvh-24px)] overflow-y-auto overflow-x-hidden border-4 border-mage bg-night p-4 sm:p-6 ${className}`}>
      {children}
    </dialog>
  )
}
