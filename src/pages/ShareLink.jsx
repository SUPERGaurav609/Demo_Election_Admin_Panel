import { toast } from 'react-toastify'

export default function ShareLink({ path }) {
  async function share(event) {
    event.stopPropagation()
    const url = new URL(path, import.meta.env.VITE_PUBLIC_URL).href
    try {
      if (navigator.share) await navigator.share({ url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success('Link copied')
      }
    } catch (err) {
      if (err.name !== 'AbortError') window.prompt('Copy this link', url)
    }
  }
  return <button type="button" className="rounded-lg bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-700" onClick={share}>Share link</button>
}
