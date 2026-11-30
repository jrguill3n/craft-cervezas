import sharp from 'sharp'
import { NextRequest, NextResponse } from 'next/server'
import { getBranch } from '@/lib/craft-content'
import { getPublishedTapList } from '@/lib/tap-list'
import { siteUrl } from '@/lib/site'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'America/Mexico_City',
})

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

async function fetchImage(url: string) {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Could not fetch image: ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

function buildOverlaySvg({
  branchName,
  itemRows,
  publishedDate,
  itemCount,
}: {
  branchName: string
  itemRows: string
  publishedDate: string
  itemCount: number
}) {
  return `<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
  <rect width="1080" height="1920" fill="#050505"/>
  <rect width="1080" height="380" fill="#000000" fill-opacity="0.56"/>
  <text x="64" y="86" fill="#f7f4ee" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="800" letter-spacing="12">CRAFT</text>
  <text x="64" y="265" fill="#f7f4ee" font-family="Arial, Helvetica, sans-serif" font-size="72" font-weight="900" letter-spacing="2">${escapeXml(branchName.toUpperCase())}</text>
  <text x="64" y="315" fill="#f47b3b" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="800" letter-spacing="5">TAP LIST</text>
  <rect x="270" y="296" width="64" height="5" fill="#f47b3b"/>
  <text x="64" y="442" fill="#a7a39d" font-family="Arial, Helvetica, sans-serif" font-size="22" font-style="italic">Cervezas disponibles en barra</text>
  <text x="1016" y="442" fill="#a7a39d" font-family="Arial, Helvetica, sans-serif" font-size="20" text-anchor="end">${itemCount} taps</text>
  <line x1="64" y1="468" x2="1016" y2="468" stroke="#454545" stroke-width="2"/>
  ${itemRows}
  <line x1="64" y1="1775" x2="1016" y2="1775" stroke="#454545" stroke-width="2"/>
  <text x="64" y="1813" fill="#87837d" font-family="Arial, Helvetica, sans-serif" font-size="18">Última actualización ${escapeXml(publishedDate)} · Hora del centro</text>
  <text x="1016" y="1813" fill="#87837d" font-family="Arial, Helvetica, sans-serif" font-size="18" text-anchor="end">craftcervezas.com</text>
  <text x="540" y="1870" fill="#67645f" font-family="Arial, Helvetica, sans-serif" font-size="16" text-anchor="middle">El abuso en el consumo de este producto es nocivo para la salud</text>
</svg>`
}

export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get('ubicacion')?.trim().toLowerCase() ?? ''
  const branch = getBranch(slug)

  if (!branch) return NextResponse.json({ error: 'Sucursal inválida' }, { status: 400 })

  try {
    const tapList = await getPublishedTapList(slug)
    if (!tapList) {
      return NextResponse.json({ error: 'Esta sucursal no tiene un Tap List publicado' }, { status: 404 })
    }

    const items = tapList.tap_list_items
    const compact = items.length > 15
    const rowHeight = compact ? 70 : 80
    const rowFontSize = compact ? 27 : 31
    const secondaryFontSize = compact ? 17 : 19
    const rows = items.map((item, index) => {
      const option = item.serving_options
        .slice()
        .sort((a, b) => a.display_order - b.display_order)[0]
      const y = 520 + index * rowHeight
      const name = escapeXml(item.beers.name)
      const details = escapeXml(`${item.beers.brewery} · ${item.beers.style}`)
      const price = option ? `$${Number(option.price).toFixed(0)}` : '—'
      return `<text x="64" y="${y}" fill="#f47b3b" font-family="Arial, Helvetica, sans-serif" font-size="${compact ? 25 : 28}" font-weight="800">${String(item.tap_number ?? index + 1).padStart(2, '0')}</text>
      <text x="126" y="${y}" fill="#f7f4ee" font-family="Arial, Helvetica, sans-serif" font-size="${rowFontSize}" font-weight="800">${name}</text>
      <text x="126" y="${y + 27}" fill="#92908c" font-family="Arial, Helvetica, sans-serif" font-size="${secondaryFontSize}">${details}</text>
      <text x="858" y="${y + 4}" fill="#b7b3ad" font-family="Arial, Helvetica, sans-serif" font-size="${compact ? 18 : 20}" text-anchor="end">${item.beers.abv}%</text>
      <text x="1016" y="${y + 4}" fill="#f47b3b" font-family="Arial, Helvetica, sans-serif" font-size="${compact ? 23 : 26}" font-weight="800" text-anchor="end">${price}</text>
      <line x1="64" y1="${y + rowHeight - 16}" x2="1016" y2="${y + rowHeight - 16}" stroke="#282828" stroke-width="1"/>`
    }).join('\n')

    const hero = await fetchImage(new URL(branch.image, siteUrl).toString())
    const heroCrop = await sharp(hero).resize(1080, 380, { fit: 'cover', position: 'centre' }).toBuffer()
    const overlay = Buffer.from(buildOverlaySvg({
      branchName: branch.name,
      itemRows: rows,
      publishedDate: tapList.published_at ? dateFormatter.format(new Date(tapList.published_at)) : 'Sin fecha',
      itemCount: items.length,
    }))
    const png = await sharp({
      create: {
        width: 1080,
        height: 1920,
        channels: 4,
        background: '#050505',
      },
    })
      .composite([
        { input: heroCrop, top: 0, left: 0 },
        { input: overlay, top: 0, left: 0 },
      ])
      .png()
      .toBuffer()

    const headers = new Headers({
      'Cache-Control': 'no-store',
      'Content-Type': 'image/png',
    })
    if (request.nextUrl.searchParams.get('download') === '1') {
      headers.set('Content-Disposition', `attachment; filename="craft-${slug}-tap-list.png"`)
    }

    return new NextResponse(png, { headers })
  } catch (error) {
    console.error('[taplist-image] Could not generate image:', error)
    return NextResponse.json({ error: 'No se pudo generar la imagen' }, { status: 500 })
  }
}
