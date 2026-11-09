import { Hero } from '../sections/Hero'
import { Statement } from '../sections/Statement'
import { CraftGrid } from '../sections/CraftGrid'
import { SignatureRail } from '../sections/SignatureRail'
import { Process } from '../sections/Process'
import { Partners, Testimonial } from '../sections/Partners'
import { Journal } from '../sections/Journal'

/**
 * The front page of the customer storefront, at /shop. It used to be the
 * site's landing page; the site now opens on its own landing page at /, and
 * this one lives inside the storefront with its cart and shop navigation.
 */
export default function Storefront() {
  return (
    <>
      <Hero />
      <Statement />
      <CraftGrid />
      <SignatureRail />
      <Process />
      <Partners />
      <Testimonial />
      <Journal />
    </>
  )
}
