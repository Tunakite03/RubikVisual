import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './IconButton'

export interface ModalProps {
  title: string
  children: ReactNode
  close: () => void
}

export function Modal({ title, children, close }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <IconButton label="Đóng" onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
      </section>
    </dialog>
  )
}
