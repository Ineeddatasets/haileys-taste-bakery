import { PastryArt } from '../components/art/PastryArt'
import { Button } from '../components/ui/Button'
import { SplitText } from '../components/motion/SplitText'

export default function NotFound() {
  return (
    <div className="shell grid min-h-[85svh] place-items-center py-32 text-center">
      <div>
        <PastryArt shape="donut" palette="choco" className="mx-auto w-44 opacity-70" />
        <SplitText
          text="Nothing baking *here*."
          as="h1"
          inView={false}
          className="mt-10 text-h2"
        />
        <p className="mx-auto mt-5 max-w-sm text-lead text-muted">
          That page came out of the oven a different shape. Try the menu instead.
        </p>
        <Button to="/menu" className="mt-9" size="lg" icon="arrow" magnetic>
          Go to the menu
        </Button>
      </div>
    </div>
  )
}
