import Link from 'next/link'

import { SampleRouteMap } from '@/components/features/landing/SampleRouteMap'
import { Logo } from '@/components/layout/Logo'
import { ROUTES } from '@/constants/routes'
import { SUPPORTED_DESTINATIONS } from '@/services/destinations/supportedDestinations'

const steps = [
  {
    title: 'Pick a city',
    detail: 'Kuala Lumpur, Bangkok or Phu Quoc, with places we have reviewed.',
  },
  {
    title: 'Answer nine questions',
    detail: 'Budget, dates, group size, food and pace. Stop any time and continue later.',
  },
  {
    title: 'Compare travel options',
    detail: 'See flights and hotels against your budget. Prices are samples for now.',
  },
  {
    title: 'Edit your days',
    detail: 'Move, lock or swap any stop. The map and daily cost follow along.',
  },
]

const lineColors = ['bg-line-rose', 'bg-line-green', 'bg-line-blue']

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href={ROUTES.HOME} className="rounded-md">
          <Logo />
        </Link>
        <Link
          href={ROUTES.LOGIN}
          className="transition-ui inline-flex min-h-11 items-center rounded-lg px-4 font-semibold text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
        >
          Sign in
        </Link>
      </header>

      <main>
        <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16 lg:px-8 lg:pb-24">
          <div>
            <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Every day of your trip, mapped from your hotel
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-neutral-700 sm:text-xl">
              Tell Roamly how you like to travel. It plans a route for each day, with times, costs
              and stops you can change.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href={ROUTES.REGISTER}
                className="transition-ui inline-flex min-h-14 items-center justify-center rounded-lg bg-sunrise-500 px-7 text-lg font-bold text-primary-900 hover:bg-sunrise-400"
              >
                Plan a trip
              </Link>
              <p className="text-neutral-600 sm:pl-2">Free account, no card needed</p>
            </div>
          </div>

          <figure className="rounded-2xl bg-neutral-100 px-3 py-6 sm:p-8">
            <SampleRouteMap className="mx-auto w-full max-w-[520px]" />
            <figcaption className="mt-4 text-center text-sm text-neutral-600">
              Sample trip: three days in Kuala Lumpur
            </figcaption>
          </figure>
        </section>

        <section className="bg-primary-900 text-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              From idea to day plan in four stops
            </h2>
            <ol className="mt-10 grid lg:mt-14 lg:grid-cols-4">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="relative pb-9 pl-12 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-8 lg:pt-12"
                >
                  {index < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-[9px] top-3 w-1.5 bg-sunrise-500 lg:bottom-auto lg:left-3 lg:right-0 lg:top-[9px] lg:h-1.5 lg:w-auto"
                    />
                  )}
                  {index > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[9px] top-0 h-3 w-1.5 bg-sunrise-500 lg:left-0 lg:top-[9px] lg:h-1.5 lg:w-3"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-0 h-6 w-6 rounded-full border-4 border-sunrise-500 bg-primary-900"
                  />
                  <h3 className="text-xl font-bold leading-6">{step.title}</h3>
                  <p className="mt-2 max-w-xs leading-7 text-neutral-200">{step.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Where you can go</h2>
          <ul className="mt-8 border-t border-neutral-200">
            {SUPPORTED_DESTINATIONS.map((destination, index) => (
              <li
                key={destination.slug}
                className="grid gap-x-8 gap-y-3 border-b border-neutral-200 py-6 md:grid-cols-[320px_1fr_auto] md:items-center"
              >
                <div className="flex items-center gap-4">
                  <span
                    className={`rounded-md px-2.5 py-1.5 text-base font-bold leading-none text-white ${lineColors[index % lineColors.length]}`}
                  >
                    {destination.airportCode}
                  </span>
                  <div>
                    <h3 className="text-2xl font-bold leading-7">{destination.name}</h3>
                    <p className="text-neutral-600">{destination.country}</p>
                  </div>
                </div>
                <p className="max-w-xl leading-7 text-neutral-700">{destination.descriptor}</p>
                <p className="font-semibold text-neutral-900">
                  {destination.attractionCount} reviewed places
                </p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-neutral-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-8">
          <Logo className="text-lg" />
          <p className="text-neutral-600">Plan less. Explore more.</p>
        </div>
      </footer>
    </div>
  )
}
