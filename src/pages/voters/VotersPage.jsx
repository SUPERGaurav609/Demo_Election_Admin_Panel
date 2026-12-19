import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { Search, UserCheck, MapPin, Phone, PlusCircle, CheckCircle2, Clock, FileText, X, MessageSquare } from 'lucide-react'
import { VotersAPI } from '../../api/adminApis'

export default function VotersPage() {
  const navigate = useNavigate()
  const [voters, setVoters] = useState([])
  const [constituencies, setConstituencies] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedConstituency, setSelectedConstituency] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)

  const [selectedVoter, setSelectedVoter] = useState(null)
  const [modalMode, setModalMode] = useState('log') // 'view' | 'log'
  const [workForm, setWorkForm] = useState({
    title: '',
    department: '',
    description: '',
    status: 'completed',
    mobile: '',
    outreachNotes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [selectedVoterIds, setSelectedVoterIds] = useState([])
  const [smsModalOpen, setSmsModalOpen] = useState(false)
  const [smsMessage, setSmsMessage] = useState('')
  const [smsSendToAll, setSmsSendToAll] = useState(false)
  const [smsSending, setSmsSending] = useState(false)

  const toggleSelectVoter = (id) => {
    setSelectedVoterIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const allPageSelected = voters.length > 0 && voters.every((v) => selectedVoterIds.includes(v._id))
  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      const pageIds = new Set(voters.map((v) => v._id))
      setSelectedVoterIds((prev) => prev.filter((id) => !pageIds.has(id)))
    } else {
      setSelectedVoterIds((prev) => Array.from(new Set([...prev, ...voters.map((v) => v._id)])))
    }
  }

  const handleSendBulkSms = async (e) => {
    e.preventDefault()
    if (!smsMessage.trim()) {
      toast.error('Please enter an SMS message')
      return
    }
    if (!smsSendToAll && selectedVoterIds.length === 0) {
      toast.error('Select at least one voter or choose Send to All')
      return
    }
    setSmsSending(true)
    try {
      const res = await VotersAPI.sendSms({
        voterIds: smsSendToAll ? undefined : selectedVoterIds,
        sendToAll: smsSendToAll,
        message: smsMessage.trim(),
      })
      const data = res?.data ?? res
      if (!data?.totalTargeted) {
        toast.warning('No valid 10-digit mobile numbers found for selected voters. Add mobile numbers or select "All Voters & Citizens".')
      } else if (data?.failedCount > 0 && data?.sentCount === 0) {
        toast.error(data?.errors?.[0] || `SMS failed for ${data.failedCount} numbers`)
      } else {
        toast.success(`SMS sent: ${data?.sentCount ?? 0} / ${data?.totalTargeted ?? 0}`)
        setSmsModalOpen(false)
        setSmsMessage('')
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to send SMS')
    } finally {
      setSmsSending(false)
    }
  }

  const fetchVoters = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        search: search.trim() || undefined,
        page,
        limit,
      }
      const res = await VotersAPI.list({ ...params, constituency: selectedConstituency || undefined })
      const payload = res?.data ?? res
      setVoters(payload?.items || [])
      setConstituencies(payload?.constituencies || [])
      setTotalPages(payload?.totalPages || 1)
      setTotal(payload?.total || 0)
    } catch (err) {
      toast.error(err.message || 'Failed to load voter list')
    } finally {
      setLoading(false)
    }
  }, [search, selectedConstituency, page, limit])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVoters()
    }, 250)
    return () => clearTimeout(timer)
  }, [fetchVoters])

  const openVoterDrawer = (voter, mode = 'log') => {
    setSelectedVoter(voter)
    setModalMode(mode)
    setWorkForm({
      title: '',
      department: '',
      description: '',
      status: 'completed',
      mobile: voter.mobile || '',
      outreachNotes: voter.outreachNotes || '',
    })
  }

  const handleLogWork = async (e) => {
    e.preventDefault()
    if (!selectedVoter || !workForm.title.trim()) {
      toast.error('Please enter work title')
      return
    }
    setSubmitting(true)
    try {
      const res = await VotersAPI.logWork(selectedVoter._id, workForm)
      const updated = res?.data ?? res
      setSelectedVoter(updated)
      setVoters((prev) => prev.map((v) => (v._id === updated._id ? updated : v)))
      setWorkForm((prev) => ({ ...prev, title: '', department: '', description: '' }))
      toast.success('Work logged & voter outreach record updated')
    } catch (err) {
      toast.error(err.message || 'Failed to log work')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-indigo-600" />
            Voter List & EPIC Lookup
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Search voters by EPIC (Voter ID), name, or booth number and log office work for future outreach.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              setSmsSendToAll(selectedVoterIds.length === 0)
              setSmsModalOpen(true)
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Send SMS {selectedVoterIds.length > 0 ? `(${selectedVoterIds.length})` : ''}
          </button>
          <div className="px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold whitespace-nowrap">
            Total Voters: {total.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by EPIC Number (e.g. ABC1234567), Name, Mobile, Booth..."
            value={search}
            onChange={(e) => {
              setPage(1)
              setSearch(e.target.value)
            }}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={selectedConstituency}
          onChange={(e) => {
            setPage(1)
            setSelectedConstituency(e.target.value)
          }}
          className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[200px]"
        >
          <option value="">All Constituencies</option>
          {constituencies.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Voters Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500 font-medium">Loading voter records...</div>
        ) : voters.length === 0 ? (
          <div className="p-10 text-center space-y-1">
            <p className="text-sm font-bold text-slate-700">No voter records found</p>
            <p className="text-xs text-slate-500">
              Voter lists are uploaded by SuperAdmin for your constituency.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-max text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600 uppercase">
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={allPageSelected}
                      onChange={toggleSelectAllPage}
                      className="rounded border-slate-300 cursor-pointer"
                      title="Select all on this page"
                    />
                  </th>
                  <th className="py-3 px-4">EPIC No.</th>
                  <th className="py-3 px-4">Voter Name</th>
                  <th className="py-3 px-4">DOB</th>
                  <th className="py-3 px-4">Guardian (S/o, W/o)</th>
                  <th className="py-3 px-4">Location / Booth</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Record</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {voters.map((voter) => (
                  <tr key={voter._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        checked={selectedVoterIds.includes(voter._id)}
                        onChange={() => toggleSelectVoter(voter._id)}
                        className="rounded border-slate-300 cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-indigo-700">{voter.epicNumber}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{voter.name}</td>
                    <td className="py-3 px-4 tabular-nums">{voter.dob ? new Date(voter.dob).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' }) : '-'}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{voter.fatherOrHusbandName || '—'}</td>
                    <td className="py-3 px-4 text-slate-800">
                        {voter.address && <div className="max-w-xs whitespace-normal">{voter.address}</div>}
                        <span className="font-semibold">{voter.areaId?.name || voter.constituency || '—'}</span>
                      <span className="text-xs text-slate-500 ml-1.5">
                        • Booth {voter.boothNumber || 'N/A'} {voter.ward ? `• ${voter.ward}` : ''}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{voter.mobile || '—'}</td>
                    <td className="py-3 px-4">
                      {voter.isNewlyRegistered ? (
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">New</span>
                      ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {voter.workHistory?.length || 0} works
                      </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          onClick={() => voter.isNewlyRegistered ? navigate(`/users/${voter._id}`) : openVoterDrawer(voter, 'view')}
                          className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold transition-colors cursor-pointer"
                        >
                          {voter.isNewlyRegistered ? 'View Profile' : 'View'}
                        </button>
                        {!voter.isNewlyRegistered && <button
                          onClick={() => openVoterDrawer(voter, 'log')}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          Log Work
                        </button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {total > 0 && (
          <div className="px-4 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-600 bg-slate-50/50">
            <div className="flex items-center gap-3 whitespace-nowrap">
              <span>
                Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total.toLocaleString('en-IN')}
              </span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value))
                  setPage(1)
                }}
                className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              >
                {[10, 20, 50, 100].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} / page
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                Previous
              </button>
              <span className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                Page {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Voter Detail & Log Work Modal */}
      {selectedVoter && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-200 flex items-center justify-between z-10">
              <div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                  EPIC: {selectedVoter.epicNumber}
                </span>
                <h2 className="text-lg font-extrabold text-slate-900 mt-1">{selectedVoter.name}</h2>
              </div>
              <button
                onClick={() => setSelectedVoter(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Voter Info Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    <strong>{selectedVoter.constituency}</strong> • Booth {selectedVoter.boothNumber || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Mobile: {selectedVoter.mobile || 'Not saved'}</span>
                </div>
                {selectedVoter.address && (
                  <div className="sm:col-span-2 text-slate-600">
                    <strong>Address:</strong> {selectedVoter.address}
                  </div>
                )}
              </div>

              {/* Log Work Form (shown in 'log' mode) */}
              {modalMode === 'log' && (
                <form onSubmit={handleLogWork} className="space-y-3 border border-slate-200 rounded-xl p-4">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4 text-indigo-600" />
                  Log Office Work / Issue Resolution
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Work Title (e.g. Ration Card / Road Repair) *"
                    value={workForm.title}
                    onChange={(e) => setWorkForm({ ...workForm, title: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Department (e.g. Water, Roads, Revenue)"
                    value={workForm.department}
                    onChange={(e) => setWorkForm({ ...workForm, department: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Work details / action taken..."
                  value={workForm.description}
                  onChange={(e) => setWorkForm({ ...workForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="tel"
                    placeholder="Update Voter Mobile (Optional)"
                    value={workForm.mobile}
                    onChange={(e) => setWorkForm({ ...workForm, mobile: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Outreach Notes for Election Follow-up"
                    value={workForm.outreachNotes}
                    onChange={(e) => setWorkForm({ ...workForm, outreachNotes: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Work Record'}
                </button>
              </form>
              )}

              {/* Work History */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  Work History ({selectedVoter.workHistory?.length || 0})
                </h3>

                {!selectedVoter.workHistory?.length ? (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg">No work logged yet for this voter.</p>
                ) : (
                  <div className="space-y-2">
                    {[...selectedVoter.workHistory].reverse().map((w, idx) => (
                      <div key={w._id || idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            {w.title}
                          </span>
                          {w.department && (
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                              {w.department}
                            </span>
                          )}
                        </div>
                        {w.description && <p className="text-xs text-slate-600">{w.description}</p>}
                        <div className="text-[11px] text-slate-400 flex items-center gap-2">
                          <Clock className="w-3 h-3" />
                          <span>{w.loggedAt ? new Date(w.loggedAt).toLocaleString('en-IN') : ''}</span>
                          {w.loggedBy && <span>• By {w.loggedBy}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {smsModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900">Send DLT SMS Update</h3>
              </div>
              <button
                type="button"
                onClick={() => setSmsModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSendBulkSms} className="p-6 space-y-4">
              <div className="flex items-center gap-4 text-sm">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="radio"
                    checked={!smsSendToAll}
                    onChange={() => setSmsSendToAll(false)}
                    disabled={selectedVoterIds.length === 0}
                  />
                  Selected Voters ({selectedVoterIds.length})
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                  <input
                    type="radio"
                    checked={smsSendToAll}
                    onChange={() => setSmsSendToAll(true)}
                  />
                  All Voters &amp; Citizens
                </label>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                  SMS Message (DLT Approved)
                </label>
                <textarea
                  rows={4}
                  value={smsMessage}
                  onChange={(e) => setSmsMessage(e.target.value)}
                  placeholder="Enter news or update message to send via DLT SMS..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSmsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={smsSending}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                >
                  {smsSending ? 'Sending...' : 'Send SMS'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
