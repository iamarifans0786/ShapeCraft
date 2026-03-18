import { useEditorStore } from '../canvas/editorStore.tsx'
import { type AnimationStep, useAnimationControls } from '../canvas3d/animationControls.tsx'
import { useState } from 'react'
import { useMotionPick } from '../canvas3d/motionPickControls'

export function AnimationPanel() {
  const { state } = useEditorStore()
  const anim = useAnimationControls()
  const pick = useMotionPick()
  const hasSelection = state.selectedIds.length > 0

  const [seqLoop, setSeqLoop] = useState(true)
  const [seqBounce, setSeqBounce] = useState(false)
  const [seqSpeed, setSeqSpeed] = useState(1)
  const [steps, setSteps] = useState<AnimationStep[]>([])
  const [stepType, setStepType] = useState<AnimationStep['type']>('move')
  const [stepDuration, setStepDuration] = useState(0.6)
  const [stepEase, setStepEase] = useState('power2.out')
  const [dx, setDx] = useState(0.8)
  const [dz, setDz] = useState(0)
  const [deg, setDeg] = useState(90)
  const [factor, setFactor] = useState(1.2)

  return (
    <section aria-label="Custom animation panel">
      <div className="panelHeader">Custom Animation</div>
      <div className="panelBody">
        <div className="animField">
          <label className="animLabel">Step</label>
          <select
            className="animSelect"
            value={stepType}
            onChange={(e) => setStepType(e.target.value as any)}
          >
            <option value="move">Move</option>
            <option value="rotate">Rotate</option>
            <option value="scale">Scale</option>
            <option value="wait">Wait</option>
          </select>
        </div>

        {stepType === 'move' ? (
          <div className="animFieldRow">
            <label className="animCheck">
              dx
              <input
                className="animNumber"
                type="number"
                step="0.1"
                value={dx}
                onChange={(e) => setDx(Number(e.target.value))}
              />
            </label>
            <label className="animCheck">
              dz
              <input
                className="animNumber"
                type="number"
                step="0.1"
                value={dz}
                onChange={(e) => setDz(Number(e.target.value))}
              />
            </label>
            <button
              className="animTiny"
              disabled={!hasSelection}
              onClick={() => {
                pick.requestMoveDelta((ndx, ndz) => {
                  setDx(Number(ndx.toFixed(2)))
                  setDz(Number(ndz.toFixed(2)))
                })
              }}
              title="Pick two points on canvas (from → to)"
            >
              Pick on canvas
            </button>
          </div>
        ) : null}

        {stepType === 'rotate' ? (
          <div className="animFieldRow">
            <label className="animCheck">
              deg
              <input
                className="animNumber"
                type="number"
                step="5"
                value={deg}
                onChange={(e) => setDeg(Number(e.target.value))}
              />
            </label>
          </div>
        ) : null}

        {stepType === 'scale' ? (
          <div className="animFieldRow">
            <label className="animCheck">
              factor
              <input
                className="animNumber"
                type="number"
                step="0.05"
                value={factor}
                onChange={(e) => setFactor(Number(e.target.value))}
              />
            </label>
          </div>
        ) : null}

        <div className="animField">
          <label className="animLabel">Duration</label>
          <input
            className="animRange"
            type="range"
            min={0.1}
            max={6}
            step={0.1}
            value={stepDuration}
            onChange={(e) => setStepDuration(Number(e.target.value))}
          />
          <div className="animValue">{stepDuration.toFixed(1)}s</div>
        </div>

        {stepType !== 'wait' ? (
          <div className="animField">
            <label className="animLabel">Ease</label>
            <select
              className="animSelect"
              value={stepEase}
              onChange={(e) => setStepEase(e.target.value)}
            >
              <option value="none">none</option>
              <option value="power1.inOut">power1.inOut</option>
              <option value="power2.out">power2.out</option>
              <option value="power3.out">power3.out</option>
              <option value="bounce.out">bounce.out</option>
            </select>
          </div>
        ) : null}

        <div className="animGrid">
          <button
            className="animBtn"
            disabled={!hasSelection}
            onClick={() => {
              const id = (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}_${Math.random()}`) as string
              const base = { id, duration: stepDuration } as any
              const step: AnimationStep =
                stepType === 'move'
                  ? { ...base, type: 'move', dx, dz, ease: stepEase }
                  : stepType === 'rotate'
                    ? { ...base, type: 'rotate', deg, ease: stepEase }
                    : stepType === 'scale'
                      ? { ...base, type: 'scale', factor, ease: stepEase }
                      : { id, type: 'wait', duration: stepDuration }
              setSteps((s) => [...s, step])
              // clear pick line after adding step
              pick.cancel()
            }}
          >
            Add Step
          </button>
          <button className="animBtn" disabled={!steps.length} onClick={() => setSteps([])}>
            Clear
          </button>
        </div>

        <div className="animSteps">
          {steps.length ? (
            steps.map((s, idx) => (
              <div key={s.id} className="animStepRow">
                <div className="animStepTitle">
                  {idx + 1}. {s.type}
                </div>
                <div className="animStepMeta">
                  {s.type === 'move' ? `dx ${s.dx}, dz ${s.dz}` : null}
                  {s.type === 'rotate' ? `${s.deg}°` : null}
                  {s.type === 'scale' ? `x${s.factor}` : null}
                  <span>{s.duration.toFixed(1)}s</span>
                </div>
                <button
                  className="animTiny"
                  onClick={() => setSteps((arr) => arr.filter((x) => x.id !== s.id))}
                >
                  Remove
                </button>
              </div>
            ))
          ) : (
            <div className="animHint">Add steps, then Preview.</div>
          )}
        </div>

        <div className="animFieldRow">
          <label className="animCheck">
            <input type="checkbox" checked={seqLoop} onChange={(e) => setSeqLoop(e.target.checked)} />
            Loop
          </label>
          <label className="animCheck">
            <input type="checkbox" checked={seqBounce} onChange={(e) => setSeqBounce(e.target.checked)} />
            Bounce
          </label>
          <label className="animCheck">
            Speed
            <input
              className="animNumber"
              type="number"
              step="0.1"
              min="0.1"
              value={seqSpeed}
              onChange={(e) => setSeqSpeed(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="animGrid">
          <button
            className="animBtn"
            disabled={!hasSelection || !steps.length}
            onClick={() => anim.previewSequence({ steps, loop: seqLoop, bounce: seqBounce, speed: seqSpeed })}
          >
            Preview
          </button>
          <button className="animBtn" disabled={!hasSelection} onClick={anim.pauseSequence}>
            Pause
          </button>
          <button className="animBtn" disabled={!hasSelection} onClick={anim.resumeSequence}>
            Resume
          </button>
          <button className="animBtn" disabled={!hasSelection} onClick={anim.stopSequence}>
            Stop
          </button>
        </div>
      </div>
    </section>
  )
}

