import type { Metadata } from 'next'
import { TapListImagePage } from '@/components/tap-list-image-page'

export const metadata: Metadata = {
  title: 'Generar Tap List para Instagram',
  robots: { index: false, follow: false },
}

export default async function TapListSharePage({
  searchParams,
}: {
  searchParams: Promise<{ ubicacion?: string }>
}) {
  const { ubicacion } = await searchParams
  return <TapListImagePage initialLocation={ubicacion ?? 'americana'} />
}
