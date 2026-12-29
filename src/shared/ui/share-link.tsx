import { useId, useRef, useState } from 'react'
import './share-link.css'

type Target = { label: string; title: string; anchor: string; params?: Record<string, string> }
type Choice = Target & { url: string }

// Build links only on demand. A copied link must not include tracking or preview parameters.
function choicesFor(targets: Target[]): Choice[] {
  const page = new URL(location.href)
  const story: Target = { label: 'История', title: document.title, anchor: '' }
  return [...targets, story].map((target) => {
    page.search = new URLSearchParams(target.params).toString()
    page.hash = target.anchor
    return { ...target, url: page.href }
  })
}

function ShareIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 15V3m-5 5 5-5 5 5M5 11H3.5v9h17v-9H19" />
    </svg>
  )
}

function CopyLink({ choice }: { choice: Choice }) {
  const input = useRef<HTMLInputElement>(null)
  const [feedback, setFeedback] = useState('')
  const { title, url } = choice

  function selectLink() {
    input.current?.focus()
    input.current?.select()
    setFeedback('Ссылка выделена. Скопируйте её вручную.')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setFeedback('Ссылка скопирована')
    } catch {
      selectLink()
    }
  }

  async function share() {
    try {
      await navigator.share({ title, url })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) selectLink()
    }
  }

  return (
    <>
      <p className="share-title">{title}</p>
      <input
        ref={input}
        aria-label="Ссылка"
        dir="ltr"
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
      />
      <div className="share-actions">
        <button type="button" onClick={copy}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden
          >
            <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
            <path d="M3.5 13H3a1 1 0 0 1-1-1V4a2 2 0 0 1 2-2h8a1 1 0 0 1 1 1v.5" />
          </svg>
          Скопировать ссылку
        </button>
        {typeof navigator.share === 'function' && (
          <button
            type="button"
            onClick={share}
            aria-label="Поделиться через приложение"
            title="Поделиться через приложение"
          >
            <ShareIcon />
          </button>
        )}
      </div>
      <p role="status">{feedback}</p>
    </>
  )
}

export function ShareLink({ targets = [] }: { targets?: Target[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useId()
  // Keep the selected chart fixed if the viewport changes while the dialog is open.
  const [choices, setChoices] = useState<Choice[]>([])
  const [index, setIndex] = useState(0)
  function open() {
    setChoices(choicesFor(targets))
    setIndex(0)
    dialog.current?.showModal()
  }

  return (
    <>
      <button
        className="share-trigger"
        type="button"
        aria-label="Поделиться"
        title="Поделиться"
        aria-haspopup="dialog"
        onClick={open}
      >
        <ShareIcon />
        <span>Поделиться</span>
      </button>
      <dialog
        className="share-dialog"
        ref={dialog}
        aria-labelledby={heading}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close()
        }}
        onClose={() => setChoices([])}
      >
        <div>
          <header>
            <strong className="display" id={heading}>
              Поделиться
            </strong>
            <button type="button" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
              ×
            </button>
          </header>
          {choices.length > 1 && (
            <div className="share-options" role="group" aria-label="Ссылка на">
              {choices.map(({ label, anchor }, i) => (
                <button
                  type="button"
                  key={anchor}
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {choices[index] && <CopyLink key={choices[index].url} choice={choices[index]} />}
        </div>
      </dialog>
    </>
  )
}
