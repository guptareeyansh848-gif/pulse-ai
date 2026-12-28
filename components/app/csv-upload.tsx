'use client'

import { CircleAlert, Download, FileSpreadsheet, LoaderCircle, RotateCcw, Upload } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { useLanguage } from '@/components/providers/language-provider'
import type { ParseResult } from '@/lib/csv'
import type { DataSource } from '@/lib/types'
import { cn } from '@/lib/utils'

type Props<T> = {
  title: string
  source: DataSource
  fileName: string | null
  rowCount: number
  requiredColumns: string[]
  optionalColumns: string[]
  parse: (file: File) => Promise<ParseResult<T>>
  onLoaded: (rows: T[], fileName: string) => void
  onReset: () => void
  onDownloadSample: () => void
}

export function CsvUpload<T>({
  title,
  source,
  fileName,
  rowCount,
  requiredColumns,
  optionalColumns,
  parse,
  onLoaded,
  onReset,
  onDownloadSample,
}: Props<T>) {
  const { t } = useLanguage()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [warning, setWarning] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setLoading(true)
    setError(null)
    setWarning(null)
    try {
      const result = await parse(file)
      if (result.ok) {
        onLoaded(result.rows, file.name)
        if (result.warnings.length) setWarning(result.warnings.join(' '))
      } else {
        setError(result.error)
      }
    } catch {
      setError('Unexpected error while reading the file.')
    } finally {
      setLoading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <section className="rise-in flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
            <FileSpreadsheet className="size-4" aria-hidden />
          </span>
          <div className="flex flex-col">
            <h2 className="text-sm font-medium text-foreground">{title}</h2>
            <p className="text-xs text-muted-foreground">
              {source === 'sample' ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-warning" aria-hidden />
                  {t('common.sampleData')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-success" aria-hidden />
                  {t('common.loadedFile', { name: fileName ?? '', rows: rowCount.toLocaleString('en-IN') })}
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onDownloadSample}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-foreground transition-colors hover:bg-secondary"
          >
            <Download className="size-3.5" aria-hidden />
            {t('common.downloadSample')}
          </button>
          {source === 'upload' && (
            <button
              type="button"
              onClick={() => {
                onReset()
                setError(null)
                setWarning(null)
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-3 text-xs text-foreground transition-colors hover:bg-secondary"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {t('common.reset')}
            </button>
          )}
        </div>
      </div>

      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFile(e.dataTransfer.files?.[0])
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-colors focus-within:outline-2 focus-within:outline-ring',
          dragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-secondary/40',
          loading && 'pointer-events-none opacity-70',
        )}
      >
        {loading ? (
          <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden />
        ) : (
          <Upload className="size-5 text-primary" aria-hidden />
        )}
        <span className="text-sm text-foreground">{loading ? t('common.uploading') : t('common.dropHere')}</span>
        <span className="text-pretty text-xs leading-relaxed text-muted-foreground">{t('common.maxSize')}</span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          disabled={loading}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </label>

      <p className="text-xs leading-relaxed text-muted-foreground">
        <span className="text-foreground/80">{t('common.requiredColumns')}:</span>{' '}
        <code className="font-mono">{requiredColumns.join(', ')}</code>
        {optionalColumns.length > 0 && (
          <>
            {' · '}
            <span className="text-foreground/80">{t('common.optionalColumns')}:</span>{' '}
            <code className="font-mono">{optionalColumns.join(', ')}</code>
          </>
        )}
      </p>

      <div aria-live="polite">
        {error && (
          <div role="alert" className="flex gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <div className="flex flex-col gap-1 text-sm">
              <p className="font-medium text-foreground">{t('common.errorTitle')}</p>
              <p className="leading-relaxed text-foreground/80">{error}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{t('common.tryAgain')}</p>
            </div>
          </div>
        )}
        {warning && !error && (
          <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-foreground/80">{warning}</p>
        )}
      </div>
    </section>
  )
}
