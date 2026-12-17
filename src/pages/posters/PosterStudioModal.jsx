import React, { useEffect, useRef, useState } from 'react'
import { X, Download, Sparkles, Upload } from 'lucide-react'
import { UploadAPI, PosterAPI } from '../../api/adminApis'

const TEMPLATES = [
  { name: 'New Year Wish', bg1: '#0f172a', bg2: '#ea580c', title: 'नववर्ष की हार्दिक शुभकामनाएँ', sub: 'आप सभी को सुख, समृद्धि एवं उत्तम स्वास्थ्य की मंगलकामनाएँ' },
  { name: 'Festival Greeting', bg1: '#7c2d12', bg2: '#f59e0b', title: 'पावन पर्व की शुभकामनाएँ', sub: 'सद्भाव, एकता और विकास का संदेश' },
  { name: 'Jan Sabha', bg1: '#064e3b', bg2: '#10b981', title: 'जन संवाद एवं जनसभा', sub: 'आपकी समस्या, हमारा समाधान — आइए मिलकर विकास करें' },
  { name: 'Vikas Sankalp', bg1: '#1e3a8a', bg2: '#3b82f6', title: 'विकास के नए आयाम', sub: 'सड़क, पानी, शिक्षा और स्वास्थ्य के लिए निरंतर प्रयास' },
]

export default function PosterStudioModal({ isOpen, onClose, onSaved }) {
  const canvasRef = useRef(null)
  const [title, setTitle] = useState(TEMPLATES[0].title)
  const [sub, setSub] = useState(TEMPLATES[0].sub)
  const [leaderName, setLeaderName] = useState('माननीय जनप्रतिनिधि')
  const [bg1, setBg1] = useState(TEMPLATES[0].bg1)
  const [bg2, setBg2] = useState(TEMPLATES[0].bg2)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const w = canvas.width
    const h = canvas.height

    const grad = ctx.createLinearGradient(0, 0, w, h)
    grad.addColorStop(0, bg1)
    grad.addColorStop(1, bg2)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)

    // Decorative border
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.lineWidth = 10
    ctx.strokeRect(20, 20, w - 40, h - 40)

    // Headline
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.font = 'bold 42px sans-serif'
    ctx.fillText(title, w / 2, 180, w - 100)

    // Subtitle
    ctx.fillStyle = 'rgba(255,255,255,0.92)'
    ctx.font = '600 22px sans-serif'
    ctx.fillText(sub, w / 2, 260, w - 120)

    // Footer bar
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fillRect(20, h - 120, w - 40, 100)
    ctx.fillStyle = '#fde047'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText(leaderName, w / 2, h - 60, w - 100)
  }, [isOpen, title, sub, leaderName, bg1, bg2])

  if (!isOpen) return null

  const handlePublish = async () => {
    if (!canvasRef.current) return
    setSaving(true)
    try {
      const blob = await new Promise((resolve) => canvasRef.current.toBlob(resolve, 'image/png'))
      const file = new File([blob], `poster-${Date.now()}.png`, { type: 'image/png' })
      const up = await UploadAPI.uploadFiles('posters', file)
      const imageUrl = up?.urls?.[0] || up?.url || ''
      await PosterAPI.create({
        title,
        category: 'Festival',
        imageUrl,
        isPublished: true,
      })
      onSaved?.()
      onClose()
    } catch (e) {
      alert(e.message || 'Failed to publish poster')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 className="text-base font-black text-gray-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" /> Canva-Style Poster & Banner Studio
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100"><X className="w-4 h-4" /></button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATES.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => { setTitle(t.title); setSub(t.sub); setBg1(t.bg1); setBg2(t.bg2) }}
                  className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-amber-100 font-bold text-gray-700"
                >
                  {t.name}
                </button>
              ))}
            </div>
            <div>
              <label className="font-bold text-gray-700 block mb-1">Headline</label>
              <input value={title} onChange={e => setTitle(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 h-9 font-bold" />
            </div>
            <div>
              <label className="font-bold text-gray-700 block mb-1">Subtitle / Message</label>
              <textarea rows={2} value={sub} onChange={e => setSub(e.target.value)} className="w-full border border-gray-200 rounded-xl p-2.5" />
            </div>
            <div>
              <label className="font-bold text-gray-700 block mb-1">Leader Name</label>
              <input value={leaderName} onChange={e => setLeaderName(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 h-9 font-bold" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-bold text-gray-700 block mb-1">Color 1</label>
                <input type="color" value={bg1} onChange={e => setBg1(e.target.value)} className="w-full h-9 rounded-lg cursor-pointer" />
              </div>
              <div>
                <label className="font-bold text-gray-700 block mb-1">Color 2</label>
                <input type="color" value={bg2} onChange={e => setBg2(e.target.value)} className="w-full h-9 rounded-lg cursor-pointer" />
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center bg-gray-50 rounded-2xl p-3 border border-gray-200">
            <canvas ref={canvasRef} width={800} height={600} className="w-full rounded-xl shadow-md" />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold">Cancel</button>
          <button type="button" disabled={saving} onClick={handlePublish} className="btn-primary px-5 py-2 text-xs font-bold flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" /> {saving ? 'Publishing...' : 'Publish Poster'}
          </button>
        </div>
      </div>
    </div>
  )
}
