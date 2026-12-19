import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import {
  Share2,
  RefreshCw,
  CheckCircle2,
  Eye,
  EyeOff,
  Pin,
  Bell,
  Radio,
  Settings,
  ExternalLink,
} from 'lucide-react'
import { api } from '../../api/adminApis'

export default function SocialMediaPage() {
  const [tab, setTab] = useState('dashboard')
  const [dashboard, setDashboard] = useState(null)
  const [posts, setPosts] = useState([])
  const [logs, setLogs] = useState([])
  const [liveSessions, setLiveSessions] = useState([])
  const [platformFilter, setPlatformFilter] = useState('all')
  const [busy, setBusy] = useState(false)
  const [liveForm, setLiveForm] = useState({ title: '', liveUrl: '', description: '' })

  const loadAll = async () => {
    try {
      const [dashRes, postRes, logRes, liveRes] = await Promise.all([
        api('GET', '/api/admin/social-media/dashboard'),
        api('GET', `/api/admin/social-media/posts?platform=${platformFilter}&limit=30`),
        api('GET', '/api/admin/social-media/sync-logs?limit=20'),
        api('GET', '/api/admin/social-media/live'),
      ])
      setDashboard(dashRes?.data ?? dashRes)
      const pData = postRes?.data ?? postRes
      setPosts(pData?.items ?? [])
      setLogs(logRes?.data ?? logRes ?? [])
      setLiveSessions(liveRes?.data ?? liveRes ?? [])
    } catch (err) {
      toast.error(err?.message || 'Failed to load social media data')
    }
  }

  useEffect(() => {
    loadAll()
  }, [platformFilter])

  const handleSyncNow = async () => {
    setBusy(true)
    try {
      await api('POST', '/api/admin/social-media/sync', { platform: 'all' })
      toast.success('Social media synced!')
      await loadAll()
    } catch (err) {
      toast.error(err?.message || 'Sync failed')
    } finally {
      setBusy(false)
    }
  }

  const togglePublish = async (post) => {
    try {
      await api('PATCH', `/api/admin/social-media/posts/${post._id}/status`, {
        isPublished: !(post.isPublished !== false),
      })
      toast.success(post.isPublished !== false ? 'Post hidden from app' : 'Post published in app')
      await loadAll()
    } catch (err) {
      toast.error(err?.message || 'Failed to update status')
    }
  }

  const togglePin = async (post) => {
    try {
      await api('PATCH', `/api/admin/social-media/posts/${post._id}/pin`, {
        isPinned: !post.isPinned,
      })
      toast.success(post.isPinned ? 'Unpinned' : 'Pinned to top')
      await loadAll()
    } catch (err) {
      toast.error(err?.message || 'Failed to update pin')
    }
  }

  const sendNotify = async (post) => {
    try {
      const res = await api('POST', `/api/admin/social-media/posts/${post._id}/notify`)
      const d = res?.data ?? res
      if (d?.alreadySent) toast.info('Notification already sent for this post')
      else toast.success('Push notification sent!')
    } catch (err) {
      toast.error(err?.message || 'Notification failed')
    }
  }

  const startManualLive = async (e) => {
    e.preventDefault()
    if (!liveForm.liveUrl.trim()) return
    setBusy(true)
    try {
      await api('POST', '/api/admin/social-media/live/manual', liveForm)
      toast.success('Manual Instagram Live started & citizens notified!')
      setLiveForm({ title: '', liveUrl: '', description: '' })
      await loadAll()
    } catch (err) {
      toast.error(err?.message || 'Failed to start live')
    } finally {
      setBusy(false)
    }
  }

  const endLive = async (id) => {
    try {
      await api('PATCH', `/api/admin/social-media/live/${id}/end`)
      toast.success('Live session ended')
      await loadAll()
    } catch (err) {
      toast.error(err?.message || 'Failed to end live')
    }
  }

  const stats = dashboard?.stats || {}
  const cfg = dashboard?.config || {}

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Share2 className="w-5 h-5 text-indigo-600" /> Social Media Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Facebook Page &amp; Instagram Business feed, live streaming, and sync history
          </p>
        </div>
        <button
          onClick={handleSyncNow}
          disabled={busy}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Sync Now
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'dashboard', label: 'Dashboard' },
          { id: 'posts', label: 'All Posts' },
          { id: 'live', label: 'Live Streaming' },
          { id: 'logs', label: 'Sync History' },
          { id: 'settings', label: 'Connected Accounts' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              tab === t.id ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Posts', val: stats.total ?? 0 },
            { label: 'Facebook Posts', val: stats.facebook ?? 0 },
            { label: 'Instagram Posts', val: stats.instagram ?? 0 },
            { label: 'Videos & Reels', val: (stats.videos ?? 0) + (stats.reels ?? 0) },
            { label: 'Published', val: stats.published ?? 0 },
            { label: 'Hidden', val: stats.hidden ?? 0 },
            { label: 'Connection', val: cfg.connectionStatus || 'disconnected' },
            { label: 'Token Valid', val: cfg.tokenValid ? 'Yes' : 'No' },
          ].map((c) => (
            <div key={c.label} className="bg-white p-4 rounded-2xl border border-slate-200">
              <div className="text-xs font-bold text-slate-500 uppercase">{c.label}</div>
              <div className="text-xl font-extrabold text-slate-900 mt-1 capitalize">{c.val}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'posts' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {['all', 'facebook', 'instagram'].map((p) => (
              <button
                key={p}
                onClick={() => setPlatformFilter(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                  platformFilter === p ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Caption</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {posts.map((post) => (
                  <tr key={post._id}>
                    <td className="py-3 px-4 font-bold uppercase text-xs">{post.platform}</td>
                    <td className="py-3 px-4 text-xs">{post.mediaType}</td>
                    <td className="py-3 px-4 max-w-sm truncate">{post.caption || '-'}</td>
                    <td className="py-3 px-4 text-xs font-bold">
                      {post.isPublished !== false ? 'Published' : 'Hidden'} {post.isPinned ? '• Pinned' : ''}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => togglePublish(post)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer"
                          title={post.isPublished !== false ? 'Hide' : 'Publish'}
                        >
                          {post.isPublished !== false ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => togglePin(post)}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            post.isPinned ? 'bg-amber-100 text-amber-700' : 'bg-slate-100'
                          }`}
                          title="Pin / Unpin"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => sendNotify(post)}
                          className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 cursor-pointer"
                          title="Send Push Notification"
                        >
                          <Bell className="w-3.5 h-3.5" />
                        </button>
                        {post.permalink && (
                          <a
                            href={post.permalink}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700"
                            title="View Original"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={startManualLive} className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Radio className="w-4 h-4 text-rose-600" /> Start Manual Instagram Live Announcement
            </h3>
            <input
              type="text"
              placeholder="Live Title"
              value={liveForm.title}
              onChange={(e) => setLiveForm({ ...liveForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
            <input
              type="url"
              placeholder="Instagram Live URL (https://instagram.com/...)"
              value={liveForm.liveUrl}
              onChange={(e) => setLiveForm({ ...liveForm, liveUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
            >
              Go Live &amp; Notify Citizens
            </button>
          </form>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-bold text-slate-900">Recent Live Sessions</h3>
            {liveSessions.map((s) => (
              <div key={s._id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-sm">{s.title}</div>
                  <div className="text-xs text-slate-500">
                    {s.platform.toUpperCase()} • {s.status}
                  </div>
                </div>
                {s.status === 'LIVE' && (
                  <button
                    onClick={() => endLive(s._id)}
                    className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    End Live
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">Platform</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Fetched / Inserted</th>
                <th className="py-3 px-4">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l._id}>
                  <td className="py-3 px-4 font-bold uppercase text-xs">{l.platform}</td>
                  <td className="py-3 px-4 text-xs font-bold">{l.status}</td>
                  <td className="py-3 px-4 text-xs">{l.fetchedCount} / {l.insertedCount}</td>
                  <td className="py-3 px-4 text-xs text-rose-600">{l.sanitizedError || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
            <div className="font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600" /> Facebook Page
            </div>
            <div className="text-xs text-slate-600">Page Name: {cfg.facebookPageName || '-'}</div>
            <div className="text-xs text-slate-600">Page ID: {cfg.facebookPageId || '-'}</div>
            <div className="text-xs text-slate-600">Status: {cfg.connectionStatus || 'disconnected'}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
            <div className="font-bold text-slate-900 flex items-center gap-2">
              <Settings className="w-4 h-4 text-pink-600" /> Instagram Business
            </div>
            <div className="text-xs text-slate-600">Username: {cfg.instagramUsername || '-'}</div>
            <div className="text-xs text-slate-600">IG Business ID: {cfg.instagramBusinessId || '-'}</div>
            <div className="text-xs text-slate-600">Enabled: {cfg.instagramEnabled ? 'Yes' : 'No'}</div>
          </div>
        </div>
      )}
    </div>
  )
}
