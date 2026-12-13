import { CubeEngine } from 'cube-state-engine'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { timerPreviewData } from '@/widgets/landing/lib/timerPreview'
import TimerPreview from '@/widgets/landing/ui/TimerPreview'

const data = timerPreviewData((key) => key.split('.').at(-1)!)
let intersection: (ratio: number) => void

function setup(reduce = false) {
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: { intersectionRatio: number }[]) => void) {
        intersection = (ratio) => act(() => callback([{ intersectionRatio: ratio }]))
      }
      observe() {}
      disconnect() {}
    }
  )
  render(<TimerPreview {...data} />)
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const advance = () =>
  act(() => {
    vi.advanceTimersByTime(7000)
  })
const current = () => screen.getByRole('button', { pressed: true }).getAttribute('aria-label')

it('starts with the three visible faces in desk2 and reaches the pictured net in six turns', () => {
  const engine = new CubeEngine(data.initial)
  const { UPPER, FRONT, RIGHT } = engine.state()
  expect([UPPER, FRONT, RIGHT].map((face) => face.flat().join(''))).toEqual(['OOOBWBBWG', 'YGYWGYYRW', 'ROBORYRRR'])
  engine.applyMoves(data.moves.join(' '))
  const state = engine.state()
  expect(
    [state.UPPER, state.RIGHT, state.FRONT, state.DOWN, state.LEFT, state.BACK].map((face) => face.flat().join(''))
  ).toEqual(['WOOBWBWBR', 'BOBWRYGRW', 'BWYOGGGYY', 'YORGYYORB', 'RRRROGGYO', 'YWGBBGOWW'])
})

it('keeps the result and rolling averages consistent for each profile', () => {
  for (const profile of data.profiles) {
    expect(profile.best).toBe((Math.min(...profile.times) / 100).toFixed(2))
    for (const row of profile.recent) {
      const times = profile.times.slice(0, row.number)
      const trimmed = (n: number) => {
        const sorted = times.slice(-n).sort((a, b) => a - b)
        const total = sorted.slice(1, -1).reduce((a, b) => a + b, 0)
        return (Math.round(total / (n - 2)) / 100).toFixed(2)
      }
      expect(row.time).toBe((times.at(-1)! / 100).toFixed(2))
      expect(row.ao5).toBe(trimmed(5))
      expect(row.ao12).toBe(trimmed(12))
    }
  }
})

it('pins the original until cycling is requested, then stops on manual selection', () => {
  setup()
  advance()
  expect(current()).toBe('Luna')
  intersection(1)
  advance()
  expect(current()).toBe('Luna')
  fireEvent.click(screen.getByRole('switch'))
  advance()
  expect(current()).toBe('Kai')
  intersection(0)
  advance()
  expect(current()).toBe('Kai')
  intersection(1)
  fireEvent.click(screen.getByRole('button', { name: 'Mika' }))
  advance()
  expect(current()).toBe('Mika')
  expect(screen.getAllByText(data.profiles[2].model).length).toBeGreaterThan(0)
  fireEvent.click(screen.getByRole('switch'))
  advance()
  expect(current()).toBe('Luna')
  fireEvent.click(screen.getByRole('button', { name: 'pause' }))
  advance()
  expect(current()).toBe('Luna')
  fireEvent.click(screen.getByRole('button', { name: 'play' }))
  advance()
  expect(current()).toBe('Kai')
})

it('allows manual selection without autoplay when reduced motion is enabled', () => {
  setup(true)
  expect(screen.getAllByRole('button')).toHaveLength(3)
  fireEvent.click(screen.getByRole('button', { name: 'Kai' }))
  advance()
  expect(current()).toBe('Kai')
})
