import { useRef, useState, type DragEvent } from 'react'
import { MAX_FILE_SIZE_BYTES } from '../../lib/excel/limits'

type FileDropzoneProps = {
  file: File | null
  onFileSelected: (file: File) => void
  error: string | null
}

const ACCEPT = '.xlsx,.xls,.csv'

export function FileDropzone({ file, onFileSelected, error }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const picked = event.dataTransfer.files?.[0]
    if (picked) onFileSelected(picked)
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
          isDragging
            ? 'border-(--color-primary) bg-(--color-primary-soft)'
            : 'border-(--color-border) bg-(--color-bg-app) hover:border-(--color-primary)'
        }`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
      >
        <span className="text-base font-medium text-(--color-text-primary)">
          גרור קובץ אקסל לכאן, או לחץ לבחירה
        </span>
        <span className="text-xs text-(--color-text-muted)">
          קבצים נתמכים: .xlsx, .xls, .csv · עד {MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB
        </span>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(event) => {
            const picked = event.target.files?.[0]
            if (picked) onFileSelected(picked)
            event.target.value = ''
          }}
        />
      </div>

      {file && !error && (
        <div className="rounded-md bg-(--color-primary-soft) px-3 py-2 text-sm text-(--color-text-secondary)">
          נבחר: <span className="font-medium">{file.name}</span> ({(file.size / 1024).toFixed(0)}KB)
        </div>
      )}

      {error && (
        <div className="rounded-md bg-(--color-danger-bg) px-3 py-2 text-sm text-(--color-danger-text)">
          {error}
        </div>
      )}
    </div>
  )
}
