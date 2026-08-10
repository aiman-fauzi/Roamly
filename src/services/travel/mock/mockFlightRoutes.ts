import { BANGKOK_MOCK_FLIGHTS, DON_MUEANG_MOCK_FLIGHTS } from './bangkokMockFixtures'
import type { MockFlightFixture } from './mockTravelFixtures'
import { PHU_QUOC_MOCK_FLIGHTS } from './phuQuocMockFixtures'

function withDirection(
  fixture: MockFlightFixture,
  direction: MockFlightFixture['direction']
): MockFlightFixture {
  return { ...fixture, direction }
}

function reverseRoundTrip(fixtures: MockFlightFixture[]): MockFlightFixture[] {
  return [
    ...fixtures
      .filter((fixture) => fixture.direction === 'return')
      .map((fixture) => withDirection(fixture, 'outbound')),
    ...fixtures
      .filter((fixture) => fixture.direction === 'outbound')
      .map((fixture) => withDirection(fixture, 'return')),
  ]
}

export function mockFlightFixturesForRoute(
  originAirportCode: string,
  destinationAirportCode: string
): MockFlightFixture[] {
  const route = `${originAirportCode.trim().toUpperCase()}:${destinationAirportCode
    .trim()
    .toUpperCase()}`
  if (route === 'KUL:PQC') return PHU_QUOC_MOCK_FLIGHTS
  if (route === 'KUL:BKK') return BANGKOK_MOCK_FLIGHTS
  if (route === 'BKK:KUL') return reverseRoundTrip(BANGKOK_MOCK_FLIGHTS)
  if (route === 'KUL:DMK') return DON_MUEANG_MOCK_FLIGHTS
  if (route === 'DMK:KUL') return reverseRoundTrip(DON_MUEANG_MOCK_FLIGHTS)
  return []
}
