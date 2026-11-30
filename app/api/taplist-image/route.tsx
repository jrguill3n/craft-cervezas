import { ImageResponse } from 'next/og'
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

function getSlug(request: NextRequest) {
  return request.nextUrl.searchParams.get('ubicacion')?.trim().toLowerCase() ?? ''
}

export async function GET(request: NextRequest) {
  const slug = getSlug(request)
  const branch = getBranch(slug)

  if (!branch) {
    return NextResponse.json({ error: 'Sucursal inválida' }, { status: 400 })
  }

  try {
    const tapList = await getPublishedTapList(slug)
    if (!tapList) {
      return NextResponse.json({ error: 'Esta sucursal no tiene un Tap List publicado' }, { status: 404 })
    }

    const items = tapList.tap_list_items
    const compact = items.length > 15
    const heroImageUrl = new URL(branch.image, siteUrl).toString()
    const logoUrl = new URL('/brand/craft-logo-blanco.png', siteUrl).toString()
    const publishedDate = tapList.published_at
      ? dateFormatter.format(new Date(tapList.published_at))
      : 'Sin fecha'

    const response = new ImageResponse(
      (
        <div
          style={{
            background: '#050505',
            color: '#f7f4ee',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'Arial, Helvetica, sans-serif',
            height: '100%',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: 380,
              justifyContent: 'flex-end',
              overflow: 'hidden',
              padding: '42px 64px 44px',
              position: 'relative',
            }}
          >
            <img
              src={heroImageUrl}
              alt=""
              style={{
                height: '100%',
                left: 0,
                objectFit: 'cover',
                position: 'absolute',
                top: 0,
                width: '100%',
              }}
            />
            <div
              style={{
                background: 'rgba(0, 0, 0, .56)',
                height: '100%',
                left: 0,
                position: 'absolute',
                top: 0,
                width: '100%',
              }}
            />
            <div style={{ alignItems: 'flex-start', display: 'flex', flexDirection: 'column', position: 'relative' }}>
              <img src={logoUrl} alt="Craft" style={{ height: 34, width: 'auto' }} />
              <div style={{ color: '#f7f4ee', fontSize: 72, fontWeight: 900, letterSpacing: 2, lineHeight: 1, marginTop: 42 }}>
                {branch.name.toUpperCase()}
              </div>
              <div style={{ alignItems: 'center', display: 'flex', marginTop: 12 }}>
                <span style={{ color: '#f47b3b', fontSize: 26, fontWeight: 800, letterSpacing: 5 }}>TAP LIST</span>
                <span style={{ background: '#f47b3b', height: 5, marginLeft: 18, width: 64 }} />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flex: 1, flexDirection: 'column', padding: '34px 64px 28px' }}>
            <div style={{ alignItems: 'flex-end', borderBottom: '2px solid #454545', display: 'flex', justifyContent: 'space-between', paddingBottom: 18 }}>
              <span style={{ color: '#a7a39d', fontSize: 22, fontStyle: 'italic' }}>Cervezas disponibles en barra</span>
              <span style={{ color: '#a7a39d', fontSize: 20 }}>{items.length} taps</span>
            </div>

            <div style={{ display: 'flex', flex: 1, flexDirection: 'column' }}>
              {items.map((item, index) => {
                const option = item.serving_options
                  .slice()
                  .sort((a, b) => a.display_order - b.display_order)[0]
                return (
                  <div
                    key={item.id}
                    style={{
                      alignItems: 'center',
                      borderBottom: '1px solid #282828',
                      display: 'flex',
                      minHeight: compact ? 70 : 80,
                      padding: compact ? '8px 0' : '11px 0',
                    }}
                  >
                    <div style={{ color: '#f47b3b', fontSize: compact ? 25 : 28, fontWeight: 800, width: 62 }}>
                      {String(item.tap_number ?? index + 1).padStart(2, '0')}
                    </div>
                    <div style={{ display: 'flex', flex: 1, flexDirection: 'column', minWidth: 0 }}>
                      <div style={{ color: '#f7f4ee', fontSize: compact ? 27 : 31, fontWeight: 800, lineHeight: 1.05 }}>
                        {item.beers.name}
                      </div>
                      <div style={{ color: '#92908c', fontSize: compact ? 17 : 19, marginTop: 6 }}>
                        {item.beers.brewery} · {item.beers.style}
                      </div>
                    </div>
                    <div style={{ color: '#b7b3ad', fontSize: compact ? 18 : 20, textAlign: 'right', width: 84 }}>
                      {item.beers.abv}%
                    </div>
                    <div style={{ color: '#f47b3b', fontSize: compact ? 23 : 26, fontWeight: 800, textAlign: 'right', width: 112 }}>
                      {option ? `$${Number(option.price).toFixed(0)}` : '—'}
                    </div>
                  </div>
                )
              })}
            </div>

            <div style={{ borderTop: '2px solid #454545', display: 'flex', justifyContent: 'space-between', paddingTop: 18 }}>
              <span style={{ color: '#87837d', fontSize: 18 }}>Última actualización {publishedDate} · Hora del centro</span>
              <span style={{ color: '#87837d', fontSize: 18 }}>craftcervezas.com</span>
            </div>
          </div>
        </div>
      ),
      { height: 1920, width: 1080 },
    )

    if (request.nextUrl.searchParams.get('download') === '1') {
      response.headers.set('Content-Disposition', `attachment; filename="craft-${slug}-tap-list.png"`)
    }

    return response
  } catch (error) {
    console.error('[taplist-image] Could not generate image:', error)
    return NextResponse.json({ error: 'No se pudo generar la imagen' }, { status: 500 })
  }
}
