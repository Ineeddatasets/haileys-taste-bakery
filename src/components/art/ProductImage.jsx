import { useState } from 'react'
import { cn } from '../../lib/cn'
import { PastryArt } from './PastryArt'

const HOST = 'https://images.unsplash.com/'

/** Builds a cropped, auto-formatted URL at a given width. */
function src(photo, w) {
  return HOST + photo + '?auto=format&fit=crop&w=' + w + '&q=72'
}

function srcSet(photo, w) {
  return src(photo, w) + ' 1x, ' + src(photo, w * 2) + ' 2x'
}

/**
 * A product photo with the hand-drawn art behind it.
 *
 * The art is the fallback, not decoration: it shows while the photo is in
 * flight and stays put if the photo never arrives, so a blocked CDN or an
 * offline demo degrades to the illustrated look rather than to empty grey
 * boxes.
 *
 * The two are layered in CSS rather than swapped by JavaScript. An earlier
 * version faded the photo in from a `load` handler, which meant the photo
 * stayed invisible whenever a state update was delayed, and the whole menu
 * silently fell back to drawings. Painting the image straight over the art
 * takes JavaScript off the critical path: an image that has not loaded yet
 * paints nothing, so the art below simply shows through.
 */
export function ProductImage({
  photo,
  shape,
  palette,
  alt,
  width = 600,
  className,
  imgClassName,
  artClassName,
  priority = false,
  rounded = 'rounded-card',
  surface = 'bg-ground-2',
}) {
  const [failed, setFailed] = useState(false)

  return (
    // `isolate` keeps the photo's z-index inside this box, so overlays and
    // text placed after it by the caller always paint on top.
    <div className={cn('relative isolate overflow-hidden', surface, rounded, className)}>
      <PastryArt
        shape={shape}
        palette={palette}
        className={cn('absolute inset-0 z-0 h-full w-full p-[12%]', artClassName)}
      />

      {photo && !failed ? (
        <img
          src={src(photo, width)}
          srcSet={srcSet(photo, width)}
          alt={alt ?? ''}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={() => setFailed(true)}
          className={cn('relative z-10 h-full w-full object-cover', imgClassName)}
        />
      ) : null}
    </div>
  )
}

/**
 * Small square thumbnail for carts, tickets and table rows.
 *
 * Eager by default: these are a few kilobytes each and only ever render
 * inside something already on screen, so deferring them buys nothing and
 * costs a visible pop-in every time a drawer or a row appears.
 */
export function ProductThumb({
  photo,
  shape,
  palette,
  alt,
  className,
  size = 160,
  priority = true,
  surface,
}) {
  return (
    <ProductImage
      photo={photo}
      shape={shape}
      palette={palette}
      alt={alt}
      width={size}
      priority={priority}
      surface={surface}
      rounded="rounded-lg"
      artClassName="p-[10%]"
      className={cn('shrink-0', className)}
    />
  )
}
