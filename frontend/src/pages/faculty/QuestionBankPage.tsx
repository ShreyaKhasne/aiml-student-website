import { ChangeEvent, useEffect, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import { ClipboardPaste, FileSpreadsheet, Trash2, Upload } from 'lucide-react'
import FacultyLayout from '../../components/layout/FacultyLayout'
import { apiRequest } from '../../services/api'
import { connectRealtime } from '../../services/realtime'

type Question = { id: number; question: string; options: string[]; answer: string; source: 'Pasted' | 'Excel' }

const sampleQuestions: Question[] = [
  { id: 1, question: 'Which data structure uses LIFO ordering?', options: ['Queue', 'Stack', 'Tree', 'Graph'], answer: 'Stack', source: 'Pasted' },
  { id: 2, question: 'Which command retrieves records from a database table?', options: ['INSERT', 'UPDATE', 'SELECT', 'DELETE'], answer: 'SELECT', source: 'Excel' },
]

function parsePastedQuestions(text: string): Question[] {
  const lines = text.replace(/\r/g, '').split('\n').map((line) => line.trim()).filter(Boolean)
  if (!lines.length) return []

  const questionStart = /^\s*(?:\d+[.)]|Question\s*\d*\s*[:.)-])\s*/i
  const optionLine = /^\s*([A-D])[\).]\s*(.+)$/i
  const answerLine = /^\s*(?:Answer|Ans|Correct Answer)\s*[:\-]\s*(.+)$/i
  const blocks: string[][] = []
  let current: string[] = []

  lines.forEach((line) => {
    if (questionStart.test(line) && current.length) {
      blocks.push(current)
      current = [line]
    } else if (/^Question\s*[:.-]/i.test(line) && current.length) {
      blocks.push(current)
      current = [line]
    } else {
      current.push(line)
    }
  })
  if (current.length) blocks.push(current)

  // Blank-line-separated paste has no explicit question numbers; split paragraphs too.
  if (blocks.length === 1) {
    const paragraphs = text.replace(/\r/g, '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    if (paragraphs.length > 1) return paragraphs.flatMap((paragraph) => parsePastedQuestions(paragraph))
  }

  return blocks.map((block, index) => {
    let question = ''
    const options: string[] = []
    let answer = ''

    block.forEach((line) => {
      const answerMatch = line.match(answerLine)
      const optionMatch = line.match(optionLine)
      if (answerMatch) {
        answer = answerMatch[1].trim()
      } else if (optionMatch) {
        options.push(optionMatch[2].trim())
      } else {
        const questionMatch = line.match(questionStart)
        if (questionMatch) {
          question = line.replace(questionMatch[0], '').trim()
        } else if (!question) {
          question = line.replace(/^Question\s*[:.-]\s*/i, '').trim()
        } else if (!answer && !options.length) {
          question += ` ${line}`
        }
      }
    })

    if (/^[A-D]$/i.test(answer)) {
      const optionIndex = answer.toUpperCase().charCodeAt(0) - 65
      answer = options[optionIndex] || answer
    }
    return { id: Date.now() + index, question, options, answer, source: 'Pasted' as const }
  }).filter((item) => item.question)
}

export default function QuestionBankPage() {
  const [tab, setTab] = useState<'paste' | 'excel'>('paste')
  const [questions, setQuestions] = useState<Question[]>(sampleQuestions)
  const [pasteText, setPasteText] = useState('')
  const [pasteMessage, setPasteMessage] = useState('')
  const [fileName, setFileName] = useState('')
  const [importMessage, setImportMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const refreshQuestions = async () => {
    try {
      const rows = await apiRequest<Array<{
        id: number
        prompt: string
        options: string[] | string | null
        correct_answer: string | null
      }>>('/api/questions')
      setQuestions(rows.map((row) => {
        const options = typeof row.options === 'string'
          ? JSON.parse(row.options)
          : row.options
        return {
          id: row.id,
          question: row.prompt,
          options: Array.isArray(options) ? options : [],
          answer: row.correct_answer || '',
          source: 'Pasted'
        }
      }))
    } catch {
      setPasteMessage('Unable to load saved questions. Please sign in to the backend.')
    }
  }

  useEffect(() => {
    void refreshQuestions()
    const socket = connectRealtime()
    const handleUpdate = (event: { resource?: string }) => {
      if (event.resource === 'questions') void refreshQuestions()
    }
    socket?.on('resource-updated', handleUpdate)
    return () => {
      socket?.off('resource-updated', handleUpdate)
    }
  }, [])

  const addPastedQuestions = async () => {
    const imported = parsePastedQuestions(pasteText)
    if (!imported.length) {
      setPasteMessage('No questions detected. Use numbered questions and Answer: lines.')
      return
    }
    try {
      for (const question of imported) {
        await apiRequest('/api/questions', {
          method: 'POST',
          body: JSON.stringify({
            subject: 'General',
            prompt: question.question,
            options: question.options,
            correctAnswer: question.answer,
            type: 'MCQ',
            marks: 1
          })
        })
      }
      setPasteMessage(`${imported.length} question(s) saved successfully.`)
      setPasteText('')
      await refreshQuestions()
    } catch (error) {
      setPasteMessage(error instanceof Error ? error.message : 'Unable to save questions.')
    }
  }

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setImportMessage('')
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[workbook.SheetNames[0]], { defval: '' })
      const imported: Question[] = []
      rows.forEach((row, index) => {
        const question = String(row.Question ?? row.question ?? '')
        const options = [row.Option1 ?? row.option1, row.Option2 ?? row.option2, row.Option3 ?? row.option3, row.Option4 ?? row.option4]
          .map((value) => String(value ?? '').trim()).filter(Boolean)
        const answer = String(row.Answer ?? row.answer ?? '')
        if (question) imported.push({ id: Date.now() + index, question, options, answer, source: 'Excel' })
      })
      for (const question of imported) {
        await apiRequest('/api/questions', {
          method: 'POST',
          body: JSON.stringify({
            subject: 'General',
            prompt: question.question,
            options: question.options,
            correctAnswer: question.answer,
            type: 'MCQ',
            marks: 1
          })
        })
      }
      setImportMessage(`${imported.length} question(s) imported successfully.`)
      await refreshQuestions()
    } catch {
      setImportMessage('Unable to read this file. Please use a valid .xlsx, .xls or .csv question file.')
    }
  }

  const deleteQuestion = async (id: number) => {
    try {
      await apiRequest(`/api/questions/${id}`, { method: 'DELETE' })
      await refreshQuestions()
    } catch (error) {
      setPasteMessage(error instanceof Error ? error.message : 'Unable to delete question.')
    }
  }

  const openExcel = () => {
    setTab('excel')
    window.setTimeout(() => fileInput.current?.click(), 0)
  }

  return (
    <FacultyLayout title="Question Bank">
      <section className="page-heading">
        <div><h2>Question Bank</h2><p>Paste questions directly or import them from an Excel/CSV file.</p></div>
        <button className="outline-button" onClick={openExcel}><Upload size={16} /> Import Excel / CSV</button>
      </section>

      <div className="question-tabs" role="tablist">
        <button className={tab === 'paste' ? 'active' : ''} onClick={() => setTab('paste')}><ClipboardPaste size={17} /> Copy & Paste Questions</button>
        <button className={tab === 'excel' ? 'active' : ''} onClick={() => setTab('excel')}><FileSpreadsheet size={17} /> Excel / CSV Import</button>
      </div>

      {tab === 'paste' && (
        <section className="panel question-workspace paste-workspace">
          <h3>Paste questions</h3>
          <p>Number each question, add options on separate lines, and include an answer.</p>
          <pre className="paste-format">1. Which data structure uses LIFO?
A) Queue
B) Stack
C) Tree
Answer: B

2. Which command retrieves records?
A) INSERT
B) UPDATE
C) SELECT
Answer: C</pre>
          <textarea className="paste-textarea" value={pasteText} onChange={(event) => setPasteText(event.target.value)} placeholder="Paste your questions here..." />
          <button className="primary-button" onClick={addPastedQuestions} disabled={!pasteText.trim()}>Add Pasted Questions</button>
          {pasteMessage && <p className="import-message">{pasteMessage}</p>}
        </section>
      )}

      {tab === 'excel' && (
        <section className="panel question-workspace">
          <div className="import-drop" onClick={() => fileInput.current?.click()}>
            <FileSpreadsheet size={34} /><strong>{fileName || 'Choose an Excel or CSV file'}</strong><span>.xlsx, .xls or .csv · Columns: Question, Option1–4, Answer</span>
            <button type="button" className="outline-button"><Upload size={16} /> Select File</button>
          </div>
          <input ref={fileInput} type="file" accept=".xlsx,.xls,.csv" hidden onChange={importFile} />
          {importMessage && <p className="import-message">{importMessage}</p>}
        </section>
      )}

      <section className="panel question-list">
        <div className="panel-heading"><div><h3>Saved questions</h3><p>{questions.length} questions in this session</p></div></div>
        {questions.map((item) => (
          <article key={item.id} className="question-row">
            <div><span className={`source source-${item.source.toLowerCase()}`}>{item.source}</span><strong>{item.question}</strong><p>{item.options.join(' · ')}</p>{item.answer && <small>Answer: {item.answer}</small>}</div>
            <button aria-label="Delete question" onClick={() => void deleteQuestion(item.id)}><Trash2 size={17} /></button>
          </article>
        ))}
      </section>
    </FacultyLayout>
  )
}
