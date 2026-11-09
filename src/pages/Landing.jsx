import { useLenis } from '../lib/useLenis'
import { LandingHeader } from '../sections/landing/LandingHeader'
import { LandingHero } from '../sections/landing/LandingHero'
import { Counters } from '../sections/landing/Counters'
import { HowItWorks } from '../sections/landing/HowItWorks'
import { Voices } from '../sections/landing/Voices'
import { Visit } from '../sections/landing/Visit'
import { LandingFooter } from '../sections/landing/LandingFooter'

/**
 * The site's own landing page, at /.
 *
 * It is deliberately not the customer storefront: no cart, no shop
 * navigation, no announcement bar. It introduces the bakery and the system
 * behind it, then sends each visitor where they belong: customers to the
 * menu or the storefront, staff to sign in.
 */
export default function Landing() {
  useLenis()

  return (
    <div className="min-h-[100dvh] bg-ink text-paper">
      <LandingHeader />
      <main>
        <LandingHero />
        <Counters />
        <HowItWorks />
        <Voices />
        <Visit />
      </main>
      <LandingFooter />
    </div>
  )
}
