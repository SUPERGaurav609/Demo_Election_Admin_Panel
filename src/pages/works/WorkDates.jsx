import { useEffect, useState } from 'react'
import { ComplaintsAPI, WorksAPI } from '../../api/adminApis'

export const displayDate = date => date ? date.slice(0, 10).split('-').reverse().join('/') : '—'

export function workDates(form) {
  if (form.complaintSearch?.trim()) throw new Error('Select a complaint or clear the search before saving')
  return {
    complaintId: form.complaintId,
    startDate: form.startDate || null,
    endDate: form.endDate || null,
  }
}

export function ComplaintLink({ id }) {
  const [label, setLabel] = useState('Linked complaint')
  useEffect(() => {
    let active = true
    WorksAPI.linkedComplaint(id).then(res => {
      const item = res?.data ?? res
      if (active && item?.complaintNumber) setLabel(item.complaintNumber + ' · ' + item.title)
    }).catch(() => {})
    return () => { active = false }
  }, [id])
  return <span>{label}</span>
}

export default function WorkDates({ form, setForm, id }) {
  const query = form.complaintSearch || ''
  const [results, setResults] = useState([])
  const [hint, setHint] = useState('')
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    let active = true
    setResults([])
    setHint('Searching...')
    const timer = setTimeout(async () => {
      try {
        const res = await ComplaintsAPI.getAll({ search: query.trim(), limit: 15 })
        if (!active) return
        const rows = (res.data ?? res).items || []
        setResults(rows)
        setHint(rows.length ? '' : 'No matching complaints')
      } catch (err) {
        if (active) setHint(err.message)
      }
    }, 300)
    return () => { active = false; clearTimeout(timer) }
  }, [query, open])

  function select(item) {
    setForm(prev => ({
      ...prev, complaintSearch: '', complaintId: item?._id ?? null,
      complaintLabel: item ? item.complaintNumber + ' · ' + item.title : '',
      complaintDate: item ? new Date(item.createdAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' }) : '',
    }))
    setOpen(false)
  }

  const input = 'mt-1 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal'
  return (
    <fieldset className="space-y-3 rounded-2xl border border-gray-200 bg-gray-50 p-3 text-xs font-semibold text-gray-700">
      <legend className="px-1 font-bold">Complaint &amp; work dates</legend>
      {form.complaintDate ? (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 break-words">
            {form.complaintLabel || <ComplaintLink id={id} />}
            <p className="mt-1 font-normal">Complaint received · {displayDate(form.complaintDate)}</p>
          </div>
          <button type="button" className="text-red-700" onClick={() => select(null)}>Unlink</button>
        </div>
      ) : (
        <div>
          <label>Link a complaint (optional)
            <input className={input} value={query} placeholder="Search complaint number or title"
              onFocus={() => setOpen(true)} onChange={e => { setForm({ ...form, complaintSearch: e.target.value }); setOpen(true) }} />
          </label>
          {open && <div className="mt-1 max-h-44 overflow-auto rounded-xl border bg-white">
            {hint && <p className="p-2">{hint}</p>}
            {results.map(item => <button key={item._id} type="button" onClick={() => select(item)}
              className="block w-full border-b p-2 text-left hover:bg-gray-100">
              {item.complaintNumber} · {item.title}
            </button>)}
            <button type="button" className="p-2 text-gray-500" onClick={() => { setOpen(false); setForm({ ...form, complaintSearch: '' }) }}>Close</button>
          </div>}
          {query.trim() && <p className="mt-1 text-amber-700">Select a result to link it before saving.</p>}
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="min-w-0">Work start date
          <input type="date" className={input} min={form.complaintDate || undefined}
            value={form.startDate || ''} onChange={e => setForm({ ...form, startDate: e.target.value })} />
        </label>
        <label className="min-w-0">Work end date
          <input type="date" className={input} min={form.startDate || form.complaintDate || undefined}
            value={form.endDate || ''} onChange={e => setForm({ ...form, endDate: e.target.value })} />
        </label>
      </div>
    </fieldset>
  )
}
