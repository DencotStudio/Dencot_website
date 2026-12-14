import { useEffect, useRef } from 'react'
import { createVortex } from '../vortex/createVortex'

export default function VortexCatalog() {
  const hostRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const vortex = createVortex(host)
    return () => vortex.destroy()
  }, [])

  return (
    <section
      ref={hostRef}
      className="vortex-catalog"
      id="catalogue"
      aria-label="Campaign catalogue"
    />
  )
}
