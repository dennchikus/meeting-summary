import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'

const limit = 20_000
const example = 'Договорились выпустить первую версию в пятницу. Аня подготовит макет. Борис проверит форму до четверга.'
const formatCount = new Intl.NumberFormat('ru-RU', { useGrouping: 'always' })
const retryMessage = 'Сервис временно недоступен. Попробуйте ещё раз.'

type Summary = {
  summary: string
  tasks: { description: string; assignee: string | null; deadline: string | null }[]
}

type RequestState =
  | { status: 'idle' | 'loading' }
  | { status: 'success'; result: Summary }
  | { status: 'error'; message: string }

function formatSummary({ summary, tasks }: Summary) {
  const taskLines = tasks.flatMap(({ description, assignee, deadline }) => [
    `- ${description}`,
    ...(assignee ? [`  - Ответственный: ${assignee}`] : []),
    ...(deadline ? [`  - Срок: ${deadline}`] : []),
  ])

  return [
    '# Резюме встречи', '', summary, '', '## Задачи', '',
    ...(taskLines.length ? taskLines : ['На встрече не зафиксировали задач']),
    '',
  ].join('\n')
}

function ResultActions({ result }: { result: Summary }) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(formatSummary(result))
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }

  function downloadSummary() {
    const file = new Blob([formatSummary(result)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = 'резюме-встречи.md'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="result-actions">
      <button className="text-button" type="button" onClick={copySummary}>
        Копировать
      </button>
      <button className="text-button" type="button" onClick={downloadSummary}>
        Скачать .md
      </button>
      <span className="export-status" role="status">
        {copyStatus === 'copied' && 'Резюме скопировано'}
        {copyStatus === 'error' && 'Не удалось скопировать. Скачайте файл.'}
      </span>
    </div>
  )
}

function App() {
  const [transcript, setTranscript] = useState('')
  const [fieldError, setFieldError] = useState(false)
  const [request, setRequest] = useState<RequestState>({ status: 'idle' })
  const transcriptField = useRef<HTMLTextAreaElement>(null)
  const loading = request.status === 'loading'

  function updateTranscript(value: string) {
    setTranscript(value)
    if (value.trim()) setFieldError(false)
    if (request.status === 'error') setRequest({ status: 'idle' })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    if (!transcript.trim()) {
      setFieldError(true)
      transcriptField.current?.focus()
      return
    }

    setRequest({ status: 'loading' })

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript }),
      })

      if (!response.ok) {
        const body = await response.json().catch(() => null)
        const detail = typeof body?.detail === 'string' && body.detail.trim()
        const fallback = response.status === 502 || response.status === 504
          ? retryMessage
          : 'Не удалось составить резюме. Попробуйте ещё раз.'

        setRequest({ status: 'error', message: detail || fallback })
        return
      }

      const result: Summary | null = await response.json().catch(() => null)
      if (typeof result?.summary !== 'string' || !Array.isArray(result.tasks)) {
        setRequest({ status: 'error', message: 'Сервис прислал неполный ответ. Попробуйте ещё раз.' })
        return
      }

      setRequest({ status: 'success', result })
    } catch {
      setRequest({ status: 'error', message: 'Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.' })
    }
  }

  return (
    <>
      <a className="skip-link" href="#transcript">Перейти к расшифровке</a>
      <main className="workspace">
        <header className="workspace-header">
          <span className="workspace-mark" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 3.75h7.5l4 4V20.25H5.5V5.25A1.5 1.5 0 0 1 7 3.75Z" />
              <path d="M14.5 3.75v4h4M8.75 11.5h6.5m-6.5 4h5" />
            </svg>
          </span>
          <h1>Резюме встречи</h1>
        </header>

        <div className="spread">
          <form className="editor" onSubmit={handleSubmit}>
            <div className="editor-heading">
              <h2><label htmlFor="transcript">Расшифровка</label></h2>
              <button
                className="text-button"
                type="button"
                disabled={loading}
                onClick={() => {
                  updateTranscript(example)
                  transcriptField.current?.focus()
                }}
              >
                Вставить пример
              </button>
            </div>

            <textarea
              id="transcript"
              name="transcript"
              autoComplete="off"
              ref={transcriptField}
              value={transcript}
              maxLength={limit}
              readOnly={loading}
              onChange={(event) => updateTranscript(event.target.value)}
              placeholder="Вставьте текст встречи…"
              aria-invalid={fieldError || undefined}
              aria-describedby={fieldError ? 'field-error character-count' : 'character-count'}
            />
            <div className="editor-meta">
              <div id="field-error" role="alert">
                {fieldError && 'Вставьте расшифровку встречи.'}
              </div>
              <span id="character-count" className="character-count">
                {formatCount.format(transcript.length)} / {formatCount.format(limit)}
              </span>
            </div>

            <div className="form-action">
              <button className="submit-button" type="submit" disabled={loading}>
                {loading && <span className="spinner" aria-hidden="true" />}
                {loading ? 'Составляем резюме…' : request.status === 'error' ? 'Повторить' : 'Составить резюме'}
              </button>
              <p className="request-error" role="alert">
                {request.status === 'error' && request.message}
              </p>
            </div>
          </form>

          <section className="result" aria-labelledby="result-title">
            <div className="result-heading">
              <h2 id="result-title">Итоги встречи</h2>
              {request.status === 'success' && <ResultActions result={request.result} />}
            </div>
            <div className="result-content" aria-busy={loading}>
              {request.status === 'success' ? (
                <>
                  <p className="summary-text">{request.result.summary}</p>
                  <section className="tasks" aria-labelledby="tasks-title">
                    <h3 id="tasks-title">Задачи</h3>
                    {request.result.tasks.length > 0 ? (
                      <ul className="task-list" role="list">
                        {request.result.tasks.map(({ description, assignee, deadline }, index) => (
                          <li key={index}>
                            <p className="task-description">{description}</p>
                            {(assignee || deadline) && (
                              <dl className="task-details">
                                {assignee && <div><dt>Ответственный</dt><dd>{assignee}</dd></div>}
                                {deadline && <div><dt>Срок</dt><dd>{deadline}</dd></div>}
                              </dl>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="muted">На встрече не зафиксировали задач</p>
                    )}
                  </section>
                </>
              ) : (
                <div className="result-placeholder">
                  <svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="8" y="4.5" width="20" height="27" rx="2" />
                    <path d="M13 11h10M13 16h10m-10 8 2 2 3-4m3 3h2" />
                  </svg>
                  <p>
                    {request.status === 'error'
                      ? 'Резюме пока недоступно'
                      : loading
                        ? 'Составляем резюме…'
                        : 'Здесь появятся итоги встречи и задачи'}
                  </p>
                </div>
              )}
            </div>
          </section>
          <span className="visually-hidden" role="status">
            {loading ? 'Составляем резюме…' : request.status === 'success' ? 'Резюме встречи готово.' : ''}
          </span>
        </div>
      </main>
    </>
  )
}

export default App
