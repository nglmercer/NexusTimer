'use client'

import { useEffect, useRef, useState } from 'react'
import { PauseGlyph, PlayGlyph, RepeatGlyph } from '@/components/ui/glyph-icons'
import type { TimerPreviewData, TimerProfile } from '../lib/timerPreview'
import { useMotionPreference } from '../model/useLandingMotion'
import TimerPreviewCube from './TimerPreviewCube'

function SessionRail({ profile }: { profile: TimerProfile }) {
  const { times, recent } = profile
  const latest = recent[0]
  const min = Math.min(...times)
  const range = Math.max(...times) - min || 1
  return (
    <div className="tp-history">
      <div className="tp-stats">
        <span />
        <span>Current</span>
        <span>Best</span>
        <span>Single</span>
        <span>{latest.time}</span>
        <b>{profile.best}</b>
        <span>Ao5</span>
        <span>{latest.ao5}</span>
        <b>{profile.best5}</b>
        <span>Ao12</span>
        <span>{latest.ao12}</span>
        <b>{profile.best12}</b>
      </div>
      <div className="tp-chart" aria-hidden>
        {times.map((time, i) => (
          <i key={i} style={{ height: 14 + (80 * (time - min)) / range + '%' }} />
        ))}
      </div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Time</th>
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

function ProfileOverlay({ profile }: { profile: TimerProfile }) {
  const latest = profile.recent[0]
  const [seconds, fraction] = latest.time.split('.')
  const delta = profile.times.at(-1)! - profile.times.at(-2)!
  return (
    <>
      <div className="tp-name">{profile.model}</div>
      <div className="tp-connected">{profile.model}</div>
      <img className="tp-avatar" src={profile.avatar} alt="" />
      <div className="tp-result">
        <div className="tp-time">
          {seconds}
          <span>.{fraction}</span>
        </div>
        <div className="tp-splits">
          {profile.turns} moves　{(profile.turns / Number(latest.time)).toFixed(2)} TPS　{profile.method}
        </div>
      </div>
      <div className="tp-device">{profile.model}</div>
      <div className="tp-summary">
        <div>
          Deviation<b>{profile.deviation}</b>
        </div>
        <div>
          Average<b>{profile.mean}</b>
        </div>
        <div>
          Best<b>{profile.best}</b>
        </div>
        <div>
          Counter<b>{profile.times.length}</b>
        </div>
      </div>
      <div
        className="tp-averages"
        data-improved={delta < 0}
        data-difference={'(' + (delta > 0 ? '+' : '') + (delta / 100).toFixed(2) + ')'}
      >
        <div>
          Ao5<b>{latest.ao5}</b>
        </div>
        <div>
          Ao12<b>{latest.ao12}</b>
        </div>
        <div>
          Best Ao5<b>{profile.best5}</b>
        </div>
        <div>
          Best Ao12<b>{profile.best12}</b>
        </div>
      </div>
      <SessionRail profile={profile} />
    </>
  )
}

export default function TimerPreview({ profiles, labels, initial, moves }: TimerPreviewData) {
  const root = useRef<HTMLDivElement>(null)
  const reduced = useMotionPreference()
  const [selected, select] = useState(0)
  const [cycle, setCycle] = useState(false)
  const [tick, setTick] = useState(0)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const profile = profiles[selected]
  const step = moves.length - Math.abs(moves.length - tick)

  useEffect(() => {
    if (!root.current) return
    let inside = false
    const update = () => setVisible(inside && !document.hidden)
    const observer = new IntersectionObserver(
      ([entry]) => {
        inside = entry.intersectionRatio >= 0.3
        update()
      },
      { threshold: 0.3 }
    )
    observer.observe(root.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  useEffect(() => {
    if (!visible || reduced || paused) return
    const id = window.setInterval(() => setTick((i) => (i + 1) % (2 * moves.length)), 1000)
    return () => window.clearInterval(id)
  }, [visible, reduced, paused, moves.length, selected])

  useEffect(() => {
    if (!cycle || !visible || reduced || paused) return
    const id = window.setInterval(() => select((i) => (i + 1) % profiles.length), 7000)
    return () => window.clearInterval(id)
  }, [cycle, visible, reduced, paused, profiles.length])

  const playback = paused ? labels.play : labels.pause
  const latest = profile.recent[0]
  return (
    <div
      className="timer-preview"
      ref={root}
      data-accent={profile.accent}
      role="group"
      aria-label={labels.preview + ' · NexusTimer · ' + labels.timer}
    >
      <div className="tp-viewport">
        <div className="tp-screen">
          {/* The supplied capture is the fixed artwork, including its wallpaper and navigation. */}
          <div
            className="tp-art"
            role="img"
            aria-label={profile.model + ' · ' + labels.time + ' ' + latest.time + ' · ' + moves.join(' ')}
          />
          {!profile.original && <ProfileOverlay profile={profile} />}
          <TimerPreviewCube initial={initial} moves={moves} step={step} visible={visible && !reduced} />
        </div>
      </div>
      <div className="tp-mobile-summary">
        <span>
          {labels.best} <b>{profile.best}</b>
        </span>
        <span>
          Ao5 <b>{latest.ao5}</b>
        </span>
        <span>
          Ao12 <b>{profile.displayAo12}</b>
        </span>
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
              setTick(0)
              setCycle(false)
            }}
          >
            <img width="26" height="26" src={avatar} alt="" />
            <span>{name}</span>
          </button>
        ))}
        {!reduced && (
          <button
            type="button"
            role="switch"
            aria-checked={cycle}
            title={labels.loop}
            aria-label={labels.loop}
            onClick={() => {
              setCycle(!cycle)
              setPaused(false)
            }}
          >
            <RepeatGlyph size={18} />
          </button>
        )}
        {!reduced && (
          <button type="button" aria-label={playback} title={playback} onClick={() => setPaused(!paused)}>
            {paused ? <PlayGlyph size={16} /> : <PauseGlyph size={16} />}
          </button>
        )}
      </div>
    </div>
  )
}
