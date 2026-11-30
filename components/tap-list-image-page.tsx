'use client'

import { Download, ExternalLink, ImageDown } from 'lucide-react'
import { useState } from 'react'

const BRANCHES = [
  { label: 'Americana', value: 'americana' },
  { label: 'Chapalita', value: 'chapalita' },
  { label: 'Providencia', value: 'providencia' },
] as const

export function TapListImagePage({ initialLocation }: { initialLocation: string }) {
  const validInitialLocation = BRANCHES.some((branch) => branch.value === initialLocation)
    ? initialLocation
    : 'americana'
  const [location, setLocation] = useState(validInitialLocation)
  const imageUrl = `/api/taplist-image?ubicacion=${location}`

  async function downloadPng() {
    const response = await fetch(imageUrl, { cache: 'no-store' })
    if (!response.ok) throw new Error('No se pudo generar la imagen')
    const svgBlob = await response.blob()
    const objectUrl = URL.createObjectURL(svgBlob)
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 1080
      canvas.height = 1920
      const context = canvas.getContext('2d')
      if (!context) return
      context.drawImage(image, 0, 0, 1080, 1920)
      canvas.toBlob((png) => {
        if (!png) return
        const downloadUrl = URL.createObjectURL(png)
        const link = document.createElement('a')
        link.href = downloadUrl
        link.download = `craft-${location}-tap-list.png`
        link.click()
        URL.revokeObjectURL(downloadUrl)
      }, 'image/png')
      URL.revokeObjectURL(objectUrl)
    }
    image.src = objectUrl
  }

  function changeLocation(nextLocation: string) {
    setLocation(nextLocation)
    window.history.replaceState({}, '', `/taplist/share?ubicacion=${nextLocation}`)
  }

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-5 py-8 md:px-10 md:py-12">
        <div className="flex flex-col gap-5 border-b border-foreground/15 pb-7 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="label-xs text-accent">CONTENIDO PARA INSTAGRAM</p>
            <h1 className="display-tight mt-3 text-4xl md:text-6xl">Generar Tap List</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
              La imagen se genera con el último Tap List publicado. Descárgala y súbela a Stories cuando quieras.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {BRANCHES.map((branch) => (
              <button
                key={branch.value}
                type="button"
                onClick={() => changeLocation(branch.value)}
                className={`min-h-11 border px-4 text-xs font-semibold tracking-widest transition-colors ${
                  location === branch.value
                    ? 'border-accent bg-accent text-accent-foreground'
                    : 'border-foreground/20 text-foreground/60 hover:border-accent hover:text-accent'
                }`}
              >
                {branch.label.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-start">
          <div className="overflow-hidden border border-foreground/15 bg-black shadow-2xl">
            <img
              key={imageUrl}
              src={imageUrl}
              alt={`Tap List de ${BRANCHES.find((branch) => branch.value === location)?.label ?? location}`}
              className="block h-auto w-full"
            />
          </div>

          <div className="flex flex-col gap-4 border-y border-foreground/15 py-6">
            <p className="label-xs text-muted-foreground">ACCIONES</p>
            <a
              href="#download"
              onClick={(event) => {
                event.preventDefault()
                void downloadPng()
              }}
              className="inline-flex min-h-12 items-center justify-center gap-2 bg-accent px-5 text-xs font-semibold tracking-widest text-accent-foreground"
            >
              <Download className="size-4" aria-hidden="true" />
              DESCARGAR PNG
            </a>
            <a
              href={imageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 border border-foreground/20 px-5 text-xs font-semibold tracking-widest text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              ABRIR IMAGEN
            </a>
            <div className="mt-3 border-t border-foreground/10 pt-5 text-sm leading-relaxed text-muted-foreground">
              <p className="flex items-center gap-2 font-semibold text-foreground">
                <ImageDown className="size-4 text-accent" aria-hidden="true" />
                Formato listo para Stories
              </p>
              <p className="mt-2">1080 × 1920 px. El archivo no se publica automáticamente en Instagram.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
