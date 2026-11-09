import { PRODUCTS } from '../../api/mock/products'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { cn } from '../../lib/cn'
import { ProductImage } from './ProductImage'

/**
 * A tilted wall of product photographs, each column drifting at its own pace
 * and in alternating directions. It shows the range of the morning bake at a
 * glance, which a single still photo could not.
 *
 * The drift is a plain CSS animation rather than a JavaScript loop, so it
 * cannot stall on a busy main thread, and it holds still under reduced
 * motion. Each column is its list twice over and moves exactly half its
 * height, which makes the loop seamless; spacing is padding rather than a
 * flex gap so both halves measure the same.
 */
export function PhotoWall({ columns = 3, speed = 64, tilt = -7, className, surface = 'bg-ink-soft' }) {
  const reduced = useReducedMotion()
  const withPhotos = PRODUCTS.filter((p) => p.photo)
  const lanes = Array.from({ length: columns }, (_, lane) =>
    withPhotos.filter((_, i) => i % columns === lane),
  )

  return (
    <div className={cn('relative overflow-hidden', className)} aria-hidden="true">
      <div
        className="absolute grid gap-4"
        style={{
          inset: '-18% -12%',
          gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))',
          transform: 'rotate(' + tilt + 'deg)',
        }}
      >
        {lanes.map((lane, index) => (
          <div
            key={index}
            className="relative h-full overflow-hidden"
            style={{ paddingTop: index % 2 ? '12%' : 0 }}
          >
            <div
              style={
                reduced
                  ? undefined
                  : {
                      animation:
                        'marquee-y ' +
                        (speed + index * 14) +
                        's linear infinite' +
                        (index % 2 ? ' reverse' : ''),
                    }
              }
            >
              {[...lane, ...lane].map((product, i) => (
                <div key={product.id + '-' + i} className="pb-4">
                  <ProductImage
                    photo={product.photo}
                    shape={product.shape}
                    palette={product.palette}
                    alt=""
                    width={360}
                    priority
                    surface={surface}
                    className="aspect-[4/5] w-full"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
