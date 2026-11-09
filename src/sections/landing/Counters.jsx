import { Link } from 'react-router-dom'
import { SplitText } from '../../components/motion/SplitText'
import { Reveal, RevealGroup, RevealItem } from '../../components/motion/Reveal'
import { ProductImage } from '../../components/art/ProductImage'
import { Icon } from '../../components/ui/Icon'
import { cn } from '../../lib/cn'

/**
 * The four roles from the architecture diagram, as a bento: one cell per
 * role, sized by how many people use it. Staff cells send people to sign in
 * with the matching role already selected.
 */
const CELLS = [
  {
    role: 'Customers',
    body: 'Order from anywhere, get your time from the kitchen, and follow the box from the oven to the counter.',
    cta: 'Visit the shop',
    to: '/shop',
    state: null,
    photo: 'photo-1623334044303-241021148842',
    shape: 'croissant',
    palette: 'butter',
    span: 'sm:col-span-2 lg:col-span-2 lg:row-span-2',
    height: 'min-h-[24rem]',
    width: 900,
  },
  {
    role: 'Cashiers',
    body: 'Ring up walk-ins, take cash, card or GCash, and hand over the receipt.',
    cta: 'Sign in',
    to: '/login',
    state: { from: '/pos' },
    photo: 'photo-1517701550927-30cf4ba1dba5',
    shape: 'eclair',
    palette: 'choco',
    span: 'sm:col-span-2 lg:col-span-2',
    height: 'min-h-[18rem]',
    width: 800,
  },
  {
    role: 'Store staff',
    body: 'Keep stock at par and move orders from the bench to the counter.',
    cta: 'Sign in',
    to: '/login',
    state: { from: '/staff' },
    photo: null,
    span: '',
    height: 'min-h-[18rem]',
  },
  {
    role: 'Managers',
    body: 'Sales, stock and the whole team on one dashboard.',
    cta: 'Sign in',
    to: '/login',
    state: { from: '/admin' },
    photo: 'photo-1602663491496-73f07481dbea',
    shape: 'cake',
    palette: 'berry',
    span: '',
    height: 'min-h-[18rem]',
    width: 600,
  },
]

export function Counters() {
  return (
    <section id="counters" className="scroll-mt-20">
      <div className="shell band">
        <SplitText text="One bakery, four *counters*." className="max-w-[16ch] text-h2 text-paper" />
        <Reveal delay={0.1}>
          <p className="mt-5 max-w-xl text-lead text-paper/65">
            The same system runs the website, the till, the bench and the office.
          </p>
        </Reveal>

        <RevealGroup
          className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[repeat(2,minmax(19rem,auto))]"
          stagger={0.08}
        >
          {CELLS.map((cell) => (
            <RevealItem key={cell.role} className={cn('h-full', cell.span)}>
              <Link
                to={cell.to}
                state={cell.state}
                className={cn(
                  'group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-card p-6 sm:p-7',
                  cell.height,
                  cell.photo ? 'bg-ink-soft' : 'bg-accent',
                )}
              >
                {cell.photo ? (
                  <>
                    <div className="absolute inset-0 -z-10">
                      <ProductImage
                        photo={cell.photo}
                        shape={cell.shape}
                        palette={cell.palette}
                        alt=""
                        width={cell.width}
                        rounded="rounded-none"
                        surface="bg-ink-soft"
                        className="h-full w-full"
                        imgClassName="transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div
                      className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/50 to-ink/5"
                      aria-hidden="true"
                    />
                  </>
                ) : null}
                <h3 className="text-h3 text-paper">{cell.role}</h3>
                <p className="mt-2 max-w-sm text-[0.9375rem] leading-relaxed text-paper/80">
                  {cell.body}
                </p>
                <span className="mt-5 inline-flex items-center gap-2 text-[0.875rem] font-medium text-paper">
                  {cell.cta}
                  <Icon
                    name="arrow"
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
