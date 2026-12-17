const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''

export default function DownloadLocationMap({ latitude, longitude, accuracyMeters, locationName, formattedAddress }) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return <span>—</span>

  const point = `${latitude},${longitude}`
  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(point)}`
  const staticMapUrl = MAPS_KEY
    ? `https://maps.googleapis.com/maps/api/staticmap?${new URLSearchParams({
      center: point,
      zoom: '16',
      size: '280x140',
      scale: '2',
      maptype: 'roadmap',
      markers: `color:red|${point}`,
      key: MAPS_KEY,
    })}`
    : ''

  return (
    <div className="min-w-36 space-y-1">
      <div className="max-w-52 font-semibold text-gray-800" title={formattedAddress || locationName || ''}>
        {locationName || formattedAddress || 'Area name unavailable'}
      </div>
      {formattedAddress && formattedAddress !== locationName &&
        <div className="max-w-52 text-[10px] leading-4 text-gray-500">{formattedAddress}</div>}
      <a className="font-semibold text-blue-700 underline" href={mapUrl} target="_blank" rel="noreferrer">
        {latitude.toFixed(5)}, {longitude.toFixed(5)}
      </a>
      <div className="text-[10px] text-gray-500">Accuracy ±{Math.round(accuracyMeters || 0)} m</div>
      {staticMapUrl && <a href={mapUrl} target="_blank" rel="noreferrer" aria-label="Open downloader location in Google Maps">
        <img src={staticMapUrl} alt="Map showing downloader location" loading="lazy"
          onError={event => { event.currentTarget.style.display = 'none' }}
          className="mt-1 h-[70px] w-36 rounded-lg border border-gray-200 object-cover" />
      </a>}
    </div>
  )
}
