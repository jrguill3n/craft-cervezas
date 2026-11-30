import { ImageDown } from 'lucide-react'

export function DownloadTapListImageButton({ branchSlug }: { branchSlug: string }) {
  const imageUrl = `/taplist/share?ubicacion=${encodeURIComponent(branchSlug)}`

  return (
    <a
      href={imageUrl}
      download
      className="label-xs inline-flex min-h-11 shrink-0 items-center gap-2 border border-foreground/25 px-3 py-2 font-semibold transition-colors hover:border-accent hover:text-accent md:px-4"
    >
      <ImageDown className="size-4" aria-hidden="true" />
      Imagen
    </a>
  )
}
