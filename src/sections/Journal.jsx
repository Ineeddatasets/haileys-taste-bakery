import { JOURNAL } from '../api/mock/products'
import { formatDate } from '../lib/cn'
import { SplitText } from '../components/motion/SplitText'
import { Reveal, RevealGroup, RevealItem } from '../components/motion/Reveal'
import { Badge } from '../components/ui/Badge'
import { Icon } from '../components/ui/Icon'

export function Journal() {
  return (
    <section className="band bg-ground-2">
      <div className="shell">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <SplitText text="Journal." className="text-h2" />
            <Reveal delay={0.15}>
              <p className="mt-6 text-lead text-ink/70">
                Notes from the bench on technique, sourcing, and the small decisions that change how
                a morning turns out.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.2}>
            <button
              type="button"
              className="group inline-flex items-center gap-2 text-[0.9375rem] font-medium transition-colors hover:text-accent"
            >
              View all
              <Icon
                name="arrowUpRight"
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </button>
          </Reveal>
        </div>

        <RevealGroup className="mt-14 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3" stagger={0.07}>
          {JOURNAL.map((entry) => (
            <RevealItem key={entry.slug}>
              <article className="group flex h-full flex-col border-t border-ink/15 py-7">
                <time
                  dateTime={entry.date}
                  className="text-[0.8125rem] tabular-nums text-muted"
                >
                  {formatDate(entry.date)}
                </time>
                <h3 className="mt-4 flex-1 text-[1.25rem] leading-snug tracking-[-0.02em] transition-colors duration-300 group-hover:text-accent">
                  {entry.title}
                </h3>
                <div className="mt-6 flex flex-wrap gap-2">
                  {entry.tags.map((tag) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                </div>
              </article>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
