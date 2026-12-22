import Image from "next/image"

import trail from "@/app/homepage-trail.module.css"

import { HomepageTrailTurn } from "./homepage-trail-turn"

const healthScreens = [
  { src: "09-prevent-home.png", alt: "WeFit Prevent home screen" },
  { src: "10-health-baseline.png", alt: "Health Baseline screen" },
  { src: "11-health-map.png", alt: "Health Map screen" },
  { src: "12-risks-and-care-gaps.png", alt: "Risks and care gaps screen" },
]

const dashboardMockupClassName = "aspect-[1593/987] h-auto w-full rounded-xl"
const dashboardSizes =
  "(min-width: 100rem) 704px, (min-width: 64rem) 45vw, (min-width: 46.67rem) 42rem, 90vw"

export function ProductsSection() {
  return (
    <section
      id="products"
      aria-labelledby="products-heading"
      className={trail.products}
    >
      <article
        data-trail-part="rail"
        className={`${trail.rail} ${trail.productsFeature} grid items-center lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12`}
      >
        <div
          data-trail-part="rail"
          className={`${trail.rail} ${trail.productsCopy} w-full max-w-2xl max-lg:mx-auto lg:contents`}
        >
          <h2
            id="products-heading"
            className="text-3xl font-bold tracking-tight mobile-lg:text-4xl sm:text-5xl xl:text-6xl"
          >
            Products
          </h2>
          <div className="mt-3 lg:col-start-1 lg:row-start-2">
            <h3 className="text-3xl font-bold tracking-tight sm:text-4xl">
              WeFit Prevent
            </h3>
            <p className="mt-4 text-base/7 text-muted-foreground sm:text-lg/8 lg:text-justify">
              WeFit Prevent is the first product in the WeFit whole-person
              health platform. It brings together a person’s health information,
              identifies gaps in preventive care and helps them decide what to
              do next.
            </p>
          </div>
        </div>
        <HomepageTrailTurn className={trail.productsFeatureTurn} />
        <div
          data-trail-part="rail"
          className={`${trail.rail} ${trail.productsScreens} grid w-full max-w-72 grid-cols-2 items-start gap-3 max-lg:mx-auto mobile-xl:max-w-2xl mobile-xl:grid-cols-4 mobile-xl:gap-2 sm:gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-none`}
        >
          {healthScreens.map((screen) => (
            <Image
              key={screen.src}
              src={`/images/products/${screen.src}`}
              alt={screen.alt}
              width={360}
              height={804}
              sizes="(min-width: 100rem) 222px, (min-width: 64rem) 15vw, (min-width: 46.67rem) 10rem, (min-width: 27.5rem) 22vw, (min-width: 20rem) 8.625rem, 44vw"
              className="h-auto w-full [clip-path:inset(0.65%_1.85%_1%_1.65%_round_16.5%_16.5%_17%_17%_/_7.6%)]"
            />
          ))}
        </div>
      </article>

      <HomepageTrailTurn className={trail.productsTurn} />
      <div
        data-trail-part="rail"
        className={`${trail.rail} ${trail.productsCards} grid gap-10 lg:grid-cols-2`}
      >
        <article className="w-full max-w-2xl max-lg:mx-auto lg:max-w-none">
          <Image
            src="/images/products/fashienos-studio-overview-futuristic.png"
            alt="FashienOS studio dashboard mockup showing order stages, studio performance, and upcoming fittings"
            width={1593}
            height={987}
            sizes={dashboardSizes}
            className={dashboardMockupClassName}
          />
          <h3 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
            FashienOS
          </h3>
          <p className="mt-3 text-base/7 text-muted-foreground sm:text-lg/8 lg:text-justify">
            I’m building FashienOS for made-to-order fashion businesses in
            Africa, starting with bespoke ateliers and bridal studios in
            Nigeria. It connects quotes, client measurements, production and
            payments so teams can see where every order stands.
          </p>
        </article>

        <article className="w-full max-w-2xl max-lg:mx-auto lg:max-w-none">
          <Image
            src="/images/products/onimisera-learner-dashboard.webp"
            alt="Onimisera learner dashboard with a sample study goal, learning activity, and mastery progress"
            width={1440}
            height={1484}
            sizes={dashboardSizes}
            className={`${dashboardMockupClassName} object-cover object-top`}
          />
          <h3 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
            Onimisera
          </h3>
          <p className="mt-2 text-sm font-bold tracking-wide text-solar-orange uppercase lg:text-justify">
            MVP complete · Pre-launch
          </p>
          <p className="mt-3 text-base/7 text-muted-foreground sm:text-lg/8 lg:text-justify">
            Onimisera’s adaptive learning and mastery engine builds a profile of
            what each learner knows and where they get stuck. It uses their
            answers to distinguish recall problems, misunderstood concepts,
            difficulty applying what they know and gaps in prerequisite
            knowledge. As the profile changes, Onimisera targets the next
            explanation or practice session using the learner’s own materials.
          </p>
        </article>
      </div>
    </section>
  )
}
