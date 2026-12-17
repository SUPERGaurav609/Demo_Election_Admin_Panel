import { useState } from 'react'
import { toast } from 'react-toastify'
import { WorksAPI } from '../../api/adminApis'

export default function PdfToggle({ work, onChange, disabled = false }) {
  const [saving, setSaving] = useState(false)
  const enabled = work.pdfEnabled === true

  async function toggle(event) {
    event.stopPropagation()
    setSaving(true)
    try {
      const res = await WorksAPI.setPdfEnabled(work._id, !enabled)
      const value = (res.data ?? res).enabled
      onChange(value)
      toast.success(value ? 'Citizen PDF downloads enabled. Verification details will be recorded.' : 'Citizen PDF downloads disabled.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <button type="button" role="switch" aria-checked={enabled} disabled={saving || disabled}
      aria-label={'Citizen PDF downloads for ' + work.title}
      title="Citizens can download immediately when enabled. Download verification is recorded."
      onClick={toggle}
      className="inline-flex items-center gap-2 rounded-lg py-1 text-xs font-semibold text-slate-700 disabled:opacity-50">
      PDF download
      <span className={'flex w-9 rounded-full p-0.5 ' + (enabled ? 'bg-emerald-600 justify-end' : 'bg-slate-400 justify-start')}>
        <span className="h-4 w-4 rounded-full bg-white shadow-sm" />
      </span>
      {saving ? '...' : enabled ? 'ON' : 'OFF'}
    </button>
  )
}
