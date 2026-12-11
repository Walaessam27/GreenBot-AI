import { Component, Suspense, memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitController } from 'three-stdlib'
import { Box, Camera, Crosshair, Layers, Maximize, Minimize, RotateCcw, Video } from 'lucide-react'
import * as T from 'three'
import { GreenhouseStructure, GroundRoute, RaisedBed } from './Environment'
import { useSurfaces } from './materials'
import { Robot } from './Robot'
import type { PlantBedPrediction } from '../types/perceptron'
import type { Point, Simulation } from './simulation'

const cameraModes = [
  { name: 'Overview', icon: Box },
  { name: 'Top View', icon: Layers },
  { name: 'Follow Robot', icon: Crosshair },
  { name: 'Robot POV', icon: Video },
] as const
type Mode = typeof cameraModes[number]['name']

function Cameras({ mode, simulation, reset }: { mode: Mode; simulation: Simulation; reset: number }) {
  const controls = useRef<OrbitController>(null)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const desired = useRef(new T.Vector3())
  const aim = useRef(new T.Vector3())
  const setup = useRef<{ mode: Mode; reset: number } | null>(null)

  useLayoutEffect(() => {
    const current = controls.current
    if (!current) return
    if (mode === 'Overview') {
      const narrow = size.width / size.height < 1.3
      camera.position.set(narrow ? 0.5 : 0.95, narrow ? 4.15 : 2.95, narrow ? 10.9 : 7.5)
      current.target.set(0, 1.26, -2.9)
    } else if (mode === 'Top View') {
      camera.position.set(0, Math.max(17.2, 10.8 * size.height / size.width), 0.001)
      current.target.set(0, 0, 0)
    }
    current.update()
  }, [camera, mode, reset, size.width, size.height])

  useFrame((_, delta) => {
    if (mode !== 'Robot POV' && mode !== 'Follow Robot') return
    const { position, yaw } = simulation
    const forwardX = Math.sin(yaw)
    const forwardZ = Math.cos(yaw)
    if (mode === 'Robot POV') {
      // The viewpoint is aligned with the lens mounted on the sensor mast.
      camera.position.set(position.x + forwardX * 0.33, 1.036, position.z + forwardZ * 0.33)
      aim.current.set(position.x + forwardX * 3, 0.85, position.z + forwardZ * 3)
    } else {
      desired.current.set(T.MathUtils.clamp(position.x - forwardX * 2.7, -4.28, 4.28), 2.48,
        T.MathUtils.clamp(position.z - forwardZ * 2.7, -6.1, 6.1))
      const immediate = setup.current?.mode !== mode || setup.current?.reset !== reset
      camera.position.lerp(desired.current, immediate ? 1 : 1 - Math.exp(-delta * 4.5))
      aim.current.set(position.x + forwardX * 0.53, 0.94, position.z + forwardZ * 0.53)
    }
    camera.lookAt(aim.current)
    setup.current = { mode, reset }
  })
  useEffect(() => {
    if (mode === 'Overview' || mode === 'Top View') setup.current = null
  }, [mode])
  return (mode === 'Overview' || mode === 'Top View') && <OrbitControls ref={controls} makeDefault
    enableDamping enablePan screenSpacePanning minDistance={2} maxDistance={36} maxPolarAngle={Math.PI / 2 - 0.025} />
}

function Scene({ simulation, selected, choose, route, predictions, mode, reset }: {
  simulation: Simulation; selected: string; choose: (id: string) => void; route: readonly Point[] | null; predictions?: ReadonlyMap<string, PlantBedPrediction>; mode: Mode; reset: number
}) {
  const maps = useSurfaces()
  return <>
    <color attach="background" args={['#a9c8d8']} />
    <fog attach="fog" args={['#bfd2df', 19, 65]} />
    <hemisphereLight args={['#e0f3ff', '#86744d', 1.65]} />
    <directionalLight castShadow position={[-3, 10, 4]} intensity={2.55} color="#fff1d4"
      shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8}
      shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-near={0.5} shadow-camera-far={25}
      shadow-normalBias={0.025} shadow-bias={-0.0002} />
    <GreenhouseStructure concrete={maps.concrete} dock={simulation.mission.dock} />
    {simulation.mission.beds.map((bed) => <RaisedBed key={bed.id} bed={bed} selected={selected === bed.id} choose={choose} simulation={simulation} maps={maps} decision={predictions?.get(bed.id)?.decision} />)}
    {route && <GroundRoute points={route} />}
    <Robot simulation={simulation} />
    <Cameras mode={mode} simulation={simulation} reset={reset} />
  </>
}

function SceneMessage({ error = false, retry }: { error?: boolean; retry?: () => void }) {
  return <div className="scene-message" role={error ? 'alert' : 'status'}>
    <strong>{error ? '3D view unavailable' : 'Loading greenhouse…'}</strong>
    {error && <><span>Check WebGL support. Mission controls and bed readings are available below.</span>
      {retry && <button onClick={retry}>Retry 3D view</button>}</>}
  </div>
}

class ScanBoundary extends Component<{ children: ReactNode; retry: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    return this.state.failed ? <SceneMessage error retry={this.props.retry} /> : this.props.children
  }
}

function Viewport(props: {
  simulation: Simulation; selected: string; choose: (id: string) => void; route: readonly Point[] | null; predictions?: ReadonlyMap<string, PlantBedPrediction>
}) {
  const [mode, setMode] = useState<Mode>('Overview')
  const [reset, setReset] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [contextLost, setContextLost] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function updateFullscreen() { setFullscreen(document.fullscreenElement === container.current) }
    function onContextLost(event: Event) {
      event.preventDefault()
      setContextLost(true)
    }
    const viewport = container.current
    document.addEventListener('fullscreenchange', updateFullscreen)
    viewport?.addEventListener('webglcontextlost', onContextLost, true)
    return () => {
      document.removeEventListener('fullscreenchange', updateFullscreen)
      viewport?.removeEventListener('webglcontextlost', onContextLost, true)
    }
  }, [])

  function retry() {
    setContextLost(false)
    setAttempt((value) => value + 1)
  }

  async function toggleFullscreen() {
    setFullscreenError('')
    try {
      if (document.fullscreenElement === container.current) await document.exitFullscreen()
      else await container.current?.requestFullscreen()
    } catch {
      setFullscreenError('Fullscreen unavailable in this browser.')
    }
  }

  const FullscreenIcon = fullscreen ? Minimize : Maximize
  return <div className="twin-viewport" ref={container}>
    <ScanBoundary key={attempt} retry={retry}>
      {contextLost ? <SceneMessage error retry={retry} /> : <Suspense fallback={<SceneMessage />}>
        <Canvas shadows={{ type: T.PCFShadowMap }} dpr={[1, 1.5]} camera={{ fov: 50, near: 0.075, far: 85 }}
          fallback={<SceneMessage error retry={retry} />} aria-label="Interactive 3D greenhouse" role="img">
          <Scene {...props} mode={mode} reset={reset} />
        </Canvas>
      </Suspense>}
    </ScanBoundary>
    <div className="twin-camera-bar" aria-label="Camera controls">
      <span className="twin-camera-caption"><Camera size={15} /> Camera</span>
      <div className="twin-camera-actions">
        {cameraModes.map(({ name, icon: Icon }) => <button key={name} onClick={() => setMode(name)} aria-pressed={mode === name}><Icon size={14} />{name}</button>)}
        <button title="Reset camera" aria-label="Reset camera" onClick={() => setReset((value) => value + 1)}><RotateCcw size={15} /></button>
        <button title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={() => void toggleFullscreen()}><FullscreenIcon size={15} /></button>
      </div>
    </div>
    {fullscreenError && <p className="twin-view-message" role="status">{fullscreenError}</p>}
    {!fullscreenError && (mode === 'Overview' || mode === 'Top View') && <p className="twin-view-message">Drag to orbit · Scroll to zoom · Right-drag to pan</p>}
  </div>
}

export default memo(Viewport)
