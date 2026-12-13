'use client'

import { useEffect, useId, useRef, useState } from 'react'
import {
  BookGlyph,
  CubeGlyph,
  DumbbellGlyph,
  Grid3Glyph,
  LineChartGlyph,
  ListOrderedGlyph,
  MessagesGlyph,
  PauseGlyph,
  PlayGlyph,
  SettingsGlyph,
  TimerGlyph,
  UsersGlyph
} from '@/components/ui/glyph-icons'
import { BrandMark } from '@/widgets/sidebar/ui/brand-mark'
import type { TimerPreviewData, TimerProfile } from '../lib/timerPreview'
import { useMotionPreference } from '../model/useLandingMotion'

type Labels = TimerPreviewData['labels']

const menu = [
  [
    'platform',
    [
      ['timer', TimerGlyph],
      ['solves', ListOrderedGlyph],
      ['statistics', LineChartGlyph],
      ['cubes', CubeGlyph],
      ['settings', SettingsGlyph]
    ]
  ],
  [
    'training',
    [
      ['trainer', DumbbellGlyph],
      ['algorithms', BookGlyph]
    ]
  ],
  [
    'community',
    [
      ['friends', UsersGlyph],
      ['messages', MessagesGlyph]
    ]
  ]
] as const

function Sidebar({ labels }: { labels: Labels }) {
  return (
    <div className="tp-menu" aria-hidden>
      {menu.map(([group, items]) => (
        <div key={group}>
          <div className="tp-caption">{labels[group]}</div>
          {items.map(([item, Icon]) => (
            <div className="tp-item" key={item} data-active={item === 'timer'}>
              <Icon size={16} />
              <span>{labels[item]}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// Project each sticker of the actual scramble onto the upper, front and right faces.
const planes = ['matrix(1 .48 -1 .48 100 4)', 'matrix(1 .48 0 1 10 47.2)', 'matrix(1 -.48 0 1 100 90.4)']
const colors: Record<string, string> = {
  W: '#fcfdff',
  Y: '#ffdc32',
  B: '#357dff',
  R: '#ff404e',
  G: '#15ca83',
  O: '#ff8d24'
}

function ScrambledCube({ faces }: Pick<TimerProfile, 'faces'>) {
  return (
    <svg className="tp-cube" viewBox="0 0 200 186" aria-hidden>
      {faces.map((face, i) => (
        <g key={i} transform={planes[i]}>
          <rect width="90" height="90" fill="#111a2d" stroke="#111a2d" strokeWidth="3" rx="4" />
          {face.map((color, j) => (
            <rect
              key={j}
              x={(j % 3) * 30 + 1.2}
              y={Math.floor(j / 3) * 30 + 1.2}
              width="27.6"
              height="27.6"
              rx="4"
              fill={colors[color]}
              stroke="#ffffff50"
              strokeWidth=".9"
            />
          ))}
          <rect width="90" height="90" rx="4" fill={['#ffffff0c', '#00051b0a', '#00143538'][i]} />
        </g>
      ))}
    </svg>
  )
}

function SolveHistory({ profile, labels }: { profile: TimerProfile; labels: Labels }) {
  const gradient = useId()
  const { times, recent } = profile
  const max = Math.max(...times)
  const range = max - Math.min(...times) || 1
  const points = times.map((time, i) => [(i * 240) / (times.length - 1), 10 + ((max - time) * 56) / range])
  return (
    <div className="tp-history">
      <div className="tp-heading">
        <LineChartGlyph size={17} />
        {labels.session}
        <span>{times.length}</span>
      </div>
      <svg className="tp-plot" viewBox="-6 0 252 82" aria-hidden>
        <defs>
          <linearGradient id={gradient} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".3" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 10H240M0 38H240M0 66H240" stroke="var(--tp-line)" strokeDasharray="4 4" />
        <polygon points={'0,81 ' + points.join(' ') + ' 240,81'} fill={'url(#' + gradient + ')'} />
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinejoin="round"
          pathLength="1"
        />
        <circle cx="240" cy={points.at(-1)![1]} r="4" fill="currentColor" stroke="var(--tp-panel)" strokeWidth="1.5" />
      </svg>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>{labels.time}</th>
            <th>Ao5</th>
            <th>Ao12</th>
          </tr>
        </thead>
        <tbody>
          {recent.map((row) => (
            <tr key={row.number}>
              <td>{row.number}</td>
              <td>{row.time}</td>
              <td>{row.ao5}</td>
              <td>{row.ao12}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TimerScene({ profile, labels }: { profile: TimerProfile; labels: Labels }) {
  const latest = profile.recent[0]
  const [seconds, fraction] = latest.time.split('.')
  return (
    <div className="tp-stage">
      <div className="tp-scramble">
        <div className="tp-caption">{labels.scramble}</div>
        <div>{profile.scramble}</div>
      </div>
      <div className="tp-result">
        <ScrambledCube faces={profile.faces} />
        <div className="tp-time">
          {seconds}
          <span>.{fraction}</span>
        </div>
        <div className="tp-model">
          <Grid3Glyph size={15} />
          {profile.model}
          <span>·</span>
          {profile.method}
        </div>
      </div>
      <div className="tp-metrics">
        {[
          [labels.best, profile.best],
          ['Ao5', latest.ao5],
          ['Ao12', latest.ao12]
        ].map(([title, value]) => (
          <div key={title}>
            <span>{title}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TimerPreview({ profiles, labels }: TimerPreviewData) {
  const root = useRef<HTMLDivElement>(null)
  const reduced = useMotionPreference()
  const [selected, select] = useState(0)
  const [paused, setPaused] = useState(false)
  const profile = profiles[selected]

  useEffect(() => {
    if (reduced || paused || !root.current) return
    let interval: number | undefined
    let visible = false
    const update = () => {
      window.clearInterval(interval)
      if (visible && !document.hidden) {
        interval = window.setInterval(() => select((index) => (index + 1) % profiles.length), 7000)
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.3
        update()
      },
      { threshold: 0.3 }
    )
    observer.observe(root.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [profiles.length, reduced, paused])

  const playback = paused ? labels.play : labels.pause
  return (
    <div
      className="timer-preview"
      ref={root}
      data-accent={profile.accent}
      role="group"
      aria-label={labels.preview + ' · NexusTimer · ' + labels.timer}
    >
      <div className="tp-toolbar">
        <div className="tp-brand" aria-hidden>
          <BrandMark />
          <strong>NEXUSTIMER</strong>
        </div>
        <div className="tp-event">
          <Grid3Glyph size={18} />
          3×3 <span className="tp-caption">{labels.preview}</span>
        </div>
        <div className="tp-profiles" role="group" aria-label={labels.profile}>
          {profiles.map(({ name, avatar }, index) => (
            <button
              type="button"
              key={name}
              aria-pressed={selected === index}
              aria-label={name}
              title={name}
              onClick={() => {
                select(index)
                setPaused(true)
              }}
            >
              <img width="28" height="28" src={avatar} alt="" />
              <span>{name}</span>
            </button>
          ))}
          {!reduced && (
            <button type="button" aria-label={playback} title={playback} onClick={() => setPaused(!paused)}>
              {paused ? <PlayGlyph size={17} /> : <PauseGlyph size={17} />}
            </button>
          )}
        </div>
      </div>
      <div className="tp-body">
        <Sidebar labels={labels} />
        <TimerScene key={profile.name} profile={profile} labels={labels} />
        <SolveHistory key={'history-' + profile.name} profile={profile} labels={labels} />
      </div>
    </div>
  )
}
