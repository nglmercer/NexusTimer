import { DEFAULT_NEXI_RECIPE, renderNexiSvg } from '@nexustimer/avatars'
import { rollingAoFromTimes } from '@nexustimer/stats'
import { inverseOf } from '../model/assembly'

// The net at the bottom of desk2.webp is the target. Undo the six pending
// turns to reproduce the stickers on the cube floating above the time.
const target = "F2 U2 L2 B2 D' B2 D B2 L2 D F2 R2 U' L F' R' D U2 F' D2 B F2"
const moves = ['D', "L'", 'D', 'L', "D'", 'F']
const initial = target + ' ' + inverseOf(moves)

// The original scene keeps the recorded session. The alternate sessions are
// fictional, with times in centiseconds, oldest first.
const sessions = [
  {
    name: 'Luna',
    accent: 'blue',
    model: 'Gan i4',
    method: 'CFOP',
    turns: 90,
    original: true,
    avatar: { head: 'headset', state: 'wink', color: '#478fff', bg: '#2e4a7a' },
    times: [
      718, 1532, 1398, 1301, 1476, 1310, 1677, 1452, 1420, 1289, 1401, 1643, 1190, 1233, 1409, 1470, 1220, 1283, 1269,
      1533, 1145, 1553, 1179, 1305, 1239, 1200, 1539
    ]
  },
  {
    name: 'Kai',
    accent: 'teal',
    model: 'MoYu WR M V10',
    method: 'Roux',
    turns: 43,
    original: false,
    avatar: { head: 'capback', state: 'cool', color: '#2dd4bf', bg: '#13706a' },
    times: [
      968, 1024, 945, 1033, 897, 994, 1172, 948, 915, 1080, 1146, 957, 1021, 899, 1026, 1156, 997, 1006, 874, 990, 1051,
      947, 1012, 888, 937, 1008, 861
    ]
  },
  {
    name: 'Mika',
    accent: 'violet',
    model: 'Tornado V3',
    method: 'CFOP',
    turns: 72,
    original: false,
    avatar: { head: 'cat', state: 'hello', color: '#ae85ff', bg: '#5a2d9c' },
    times: [
      1940, 1833, 2105, 2047, 1992, 2143, 2109, 2315, 1844, 2416, 2108, 2356, 2230, 2126, 1997, 2317, 2052, 1893, 2148,
      1927, 2048, 1830, 2017, 2149, 1921, 1973, 1825
    ]
  }
] as const

const displayTime = (centiseconds: number) => (Math.round(centiseconds) / 100).toFixed(2)

function prepareProfile({ times, avatar, ...profile }: (typeof sessions)[number]) {
  const sample = { values: Float64Array.from(times), exact: true }
  const ao5 = rollingAoFromTimes(sample, 5)
  const ao12 = rollingAoFromTimes(sample, 12)
  const mean = times.reduce((sum, time) => sum + time, 0) / times.length
  const deviation = Math.sqrt(times.reduce((sum, time) => sum + (time - mean) ** 2, 0) / times.length)
  const svg = renderNexiSvg({ ...DEFAULT_NEXI_RECIPE, ...avatar })
  return {
    ...profile,
    avatar: 'data:image/svg+xml,' + encodeURIComponent(svg),
    times,
    mean: displayTime(mean),
    deviation: displayTime(deviation),
    best: displayTime(Math.min(...times)),
    best5: displayTime(Math.min(...ao5)),
    best12: displayTime(Math.min(...ao12)),
    // The captured session truncates its last Ao12 to 13.23.
    displayAo12: profile.original ? '13.23' : displayTime(ao12.at(-1)!),
    recent: Array.from({ length: 16 }, (_, offset) => ({
      number: times.length - offset,
      time: displayTime(times.at(-1 - offset)!),
      ao5: displayTime(ao5.at(-1 - offset)!),
      ao12: displayTime(ao12.at(-1 - offset)!)
    }))
  }
}

const profiles = sessions.map(prepareProfile)

export function timerPreviewData(t: (key: string) => string) {
  return {
    profiles,
    initial,
    moves,
    labels: {
      preview: t('Index.AccountPage.preview'),
      timer: t('Index.NavMain.timer'),
      best: t('Index.PageAside.best'),
      time: t('Index.SolvesRail.time'),
      play: t('Index.ReplayPlayer.play'),
      pause: t('Index.ReplayPlayer.pause'),
      loop: t('Index.ReplayPlayer.loop') + ' · ' + t('Index.PrivacyPage.profile-section'),
      profile: t('Index.PrivacyPage.profile-section')
    }
  }
}

export type TimerPreviewData = ReturnType<typeof timerPreviewData>
export type TimerProfile = TimerPreviewData['profiles'][number]
