import { DEFAULT_NEXI_RECIPE, renderNexiSvg } from '@nexustimer/avatars'
import { rollingAoFromTimes } from '@nexustimer/stats'
import { CubeEngine } from 'cube-state-engine'

// Fictional sessions, oldest first, in centiseconds. Only the prepared view data reaches the browser.
const sessions = [
  {
    name: 'Luna',
    accent: 'blue',
    model: 'GAN 14',
    method: 'CFOP',
    avatar: { head: 'headset', state: 'wink', color: '#478fff', bg: '#2e4a7a' },
    scramble: "R2 F U2 B' L2 D R' B2 U' F2 L D2 B' R U L2 F' U2 R2",
    times: [1590, 1421, 1476, 1310, 1677, 1452, 1420, 1289, 1401, 1530, 1347, 1441, 1277, 1195, 1486, 1367, 1406, 1284]
  },
  {
    name: 'Kai',
    accent: 'teal',
    model: 'MoYu WR M V10',
    method: 'Roux',
    avatar: { head: 'capback', state: 'cool', color: '#2dd4bf', bg: '#13706a' },
    scramble: "B L2 F2 D R U' L' F U2 D2 B R2 F' D2 R2 U' B2 R' U2",
    times: [1080, 1146, 957, 1021, 899, 1026, 1156, 997, 1006, 874, 990, 1051, 947, 1012, 888, 937, 1008, 861]
  },
  {
    name: 'Mika',
    accent: 'violet',
    model: 'Tornado V3',
    method: 'CFOP',
    avatar: { head: 'cat', state: 'hello', color: '#ae85ff', bg: '#5a2d9c' },
    scramble: "F2 U' L2 B2 R D2 F R' U R2 B' D L2 U' R2 D' B2 F' U",
    times: [2416, 2108, 2356, 2230, 2126, 1997, 2317, 2052, 1893, 2148, 1927, 2048, 1830, 2017, 2149, 1921, 1973, 1825]
  }
] as const

const displayTime = (centiseconds: number) => (Math.round(centiseconds) / 100).toFixed(2)

function prepareProfile({ times, avatar, ...profile }: (typeof sessions)[number]) {
  const sample = { values: Float64Array.from(times), exact: true }
  const ao5 = rollingAoFromTimes(sample, 5)
  const ao12 = rollingAoFromTimes(sample, 12)
  const { UPPER, FRONT, RIGHT } = new CubeEngine(profile.scramble).state()
  const svg = renderNexiSvg({ ...DEFAULT_NEXI_RECIPE, ...avatar })
  return {
    ...profile,
    avatar: 'data:image/svg+xml,' + encodeURIComponent(svg),
    faces: [UPPER.flat(), FRONT.flat(), RIGHT.flat()],
    times,
    best: displayTime(Math.min(...times)),
    recent: Array.from({ length: 6 }, (_, offset) => ({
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
    labels: {
      preview: t('Index.AccountPage.preview'),
      timer: t('Index.NavMain.timer'),
      solves: t('Index.NavMain.solves'),
      statistics: t('Index.NavMain.statistics'),
      cubes: t('Index.NavMain.cubes'),
      settings: t('Index.NavMain.settings'),
      training: t('Index.NavMain.training'),
      trainer: t('Index.NavMain.trainer'),
      algorithms: t('LandingPage.footer.algorithms'),
      community: t('Index.NavMain.community'),
      friends: t('Index.NavMain.friends'),
      messages: t('Index.NavMain.messages'),
      platform: t('Index.NavMain.platform'),
      best: t('Index.PageAside.best'),
      time: t('Index.SolvesRail.time'),
      session: t('Index.SolvesRail.session'),
      play: t('Index.ReplayPlayer.play'),
      pause: t('Index.ReplayPlayer.pause'),
      profile: t('Index.PrivacyPage.profile-section'),
      scramble: t('Index.leaderboard-solve-details.scramble')
    }
  }
}

export type TimerPreviewData = ReturnType<typeof timerPreviewData>
export type TimerProfile = TimerPreviewData['profiles'][number]
