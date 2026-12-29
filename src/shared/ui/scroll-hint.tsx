import { useLayoutEffect, useRef } from 'react'
import './scroll-hint.css'

// Place last in the dialog's content wrapper. Both the window and its
// contents may resize after opening (lazy tables, expanded rows, fonts).
export function ScrollHint() {
  const hint = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const node = hint.current!
    const dialog = node.closest('dialog')!
    const update = () => {
      node.hidden = dialog.scrollHeight - dialog.clientHeight - dialog.scrollTop <= 2
    }
    const resize = new ResizeObserver(update)
    resize.observe(dialog)
    resize.observe(node.parentElement!)
    dialog.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      resize.disconnect()
      dialog.removeEventListener('scroll', update)
    }
  }, [])
  return (
    <span ref={hint} className="scroll-hint" aria-hidden="true" hidden>
      <span>Прокрутите ниже ↓</span>
    </span>
  )
}
