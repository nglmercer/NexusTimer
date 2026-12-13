'use client'

import { useEffect, useRef, useState } from 'react'
import { inverseOf } from '../model/assembly'
import type { SolveCube } from '../lib/mountSolveCube'

// Keep one Cubelet renderer for the whole preview, including profile changes.
export default function TimerPreviewCube({
  initial,
  moves,
  step,
  visible
}: {
  initial: string
  moves: readonly string[]
  step: number
  visible: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [cube, setCube] = useState<SolveCube | null>(null)
  const previous = useRef<{ initial: string; step: number; cube: SolveCube } | null>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!visible || !canvas || !window.WebGL2RenderingContext) return
    const controller = new AbortController()
    let dispose = () => {}
    import('../lib/mountSolveCube')
      .then(async ({ mountSolveCube }) => {
        const instance = await mountSolveCube(canvas, '', controller.signal)
        if (!instance) return
        if (controller.signal.aborted) {
          instance.dispose()
          return
        }
        instance.view.camera.longitude = 0.695
        instance.view.camera.latitude = 0.67
        instance.view.camera.distance = 8.5
        instance.view.tempoScale = 1.1
        const resize = new ResizeObserver(() => instance.view.invalidate())
        resize.observe(canvas)
        dispose = () => {
          resize.disconnect()
          instance.dispose()
        }
        setCube(instance)
      })
      .catch(() => {
        /* The static preview remains available without WebGL. */
      })
    return () => {
      controller.abort()
      dispose()
      previous.current = null
      setCube(null)
    }
  }, [visible])

  useEffect(() => {
    if (!cube) return
    const last = previous.current
    if (last?.cube === cube && last.initial === initial && Math.abs(step - last.step) === 1) {
      cube.view.play(step > last.step ? moves[step - 1] : inverseOf([moves[step]]))
    } else {
      cube.view.show([initial, ...moves.slice(0, step)].join(' '))
    }
    previous.current = { initial, step, cube }
  }, [cube, initial, moves, step])

  return <canvas className="tp-live-cube" ref={ref} aria-hidden data-ready={!!cube} />
}
