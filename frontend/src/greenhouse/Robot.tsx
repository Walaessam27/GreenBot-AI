import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as T from 'three'
import { randomizer } from './materials'
import { angleDelta, type Simulation } from './simulation'

const tireRadius = 0.205
const wheelTrack = 0.43

function Logo() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#176044'
    ctx.beginPath()
    ctx.ellipse(58, 59, 43, 20, -0.62, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(26, 72, 24, 12, 0.67, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = 'bold 63px system-ui'
    ctx.fillText('GreenBot AI', 106, 83)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  return <>{[-1, 1].map((side) => <mesh key={side} position={[side * 0.346, 0.45, 0]} rotation={[0, side * Math.PI / 2, 0]}>
    <planeGeometry args={[0.65, 0.1625]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
  </mesh>)}</>
}

function Wheel({ simulation, x, z }: { simulation: Simulation; x: number; z: number }) {
  const wheel = useRef<T.Group>(null!)
  const treads = useRef<T.InstancedMesh>(null!)
  const side = Math.sign(x)
  useLayoutEffect(() => {
    const transform = new T.Object3D()
    for (let i = 0; i < 36; i++) {
      const angle = Math.floor(i / 2) * Math.PI / 9
      transform.position.set(i % 2 ? 0.044 : -0.044, Math.cos(angle) * 0.195, Math.sin(angle) * 0.195)
      transform.rotation.set(angle, i % 2 ? 0.32 : -0.32, 0)
      transform.updateMatrix()
      treads.current.setMatrixAt(i, transform.matrix)
    }
    treads.current.instanceMatrix.needsUpdate = true
    treads.current.computeBoundingSphere()
  }, [])
  useFrame(() => {
    wheel.current.rotation.x = (simulation.wheelTravel - side * simulation.turnTravel * wheelTrack) / tireRadius
  })
  return <group ref={wheel} position={[x, tireRadius + 0.014, z]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.194, 0.194, 0.17, 28]} /><meshStandardMaterial color="#222724" roughness={0.96} />
    </mesh>
    <instancedMesh ref={treads} args={[undefined, undefined, 36]} castShadow>
      <boxGeometry args={[0.078, 0.032, 0.055]} /><meshStandardMaterial color="#343a37" roughness={0.96} />
    </instancedMesh>
    <mesh position={[side * 0.087, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.112, 0.112, 0.025, 20]} /><meshStandardMaterial color="#819588" metalness={0.62} roughness={0.39} />
    </mesh>
    <mesh position={[side * 0.105, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.061, 0.061, 0.035, 14]} /><meshStandardMaterial color="#254835" metalness={0.42} />
    </mesh>
  </group>
}

export function Robot({ simulation }: { simulation: Simulation }) {
  const robot = useRef<T.Group>(null!)
  const turret = useRef<T.Group>(null!)
  const pivot = useRef<T.Group>(null!)
  const fill = useRef<T.Mesh>(null!)
  const outlet = useRef<T.Object3D>(null!)
  const droplets = useRef<T.InstancedMesh>(null!)
  const transform = useMemo(() => new T.Object3D(), [])
  const origin = useMemo(() => new T.Vector3(), [])
  const seeds = useMemo(() => {
    const random = randomizer(1302)
    return Array.from({ length: 208 }, () => [random(), random(), random(), random()])
  }, [])
  useFrame((_, delta) => {
    robot.current.position.set(simulation.position.x, 0, simulation.position.z)
    robot.current.rotation.y = simulation.yaw
    fill.current.scale.y = simulation.tank / 100
    fill.current.position.y = 0.722 + 0.102 * fill.current.scale.y
    const target = simulation.spraying ? simulation.target : undefined
    const localYaw = target
      ? angleDelta(simulation.yaw, Math.atan2(target.position.x - simulation.position.x, target.position.z - simulation.position.z))
      : 0.76
    if (simulation.phase !== 'PAUSED') {
      turret.current.rotation.y += angleDelta(turret.current.rotation.y, localYaw) * (1 - Math.exp(-delta * 14))
      pivot.current.rotation.x = T.MathUtils.damp(pivot.current.rotation.x, target ? -0.16 : 0.32, 12, delta)
    }
    droplets.current.visible = Boolean(target)
    if (!target) return
    outlet.current.getWorldPosition(origin)
    seeds.forEach(([offset, a, b, size], index) => {
      const splash = index >= 164
      const progress = simulation.wateringElapsed * (splash ? 1.7 : 2.15) - offset
      const t = progress - Math.floor(progress)
      const x = target.position.x + (a - 0.5) * 1.35
      const z = target.position.z + (b - 0.5) * 1.36
      if (splash) {
        transform.position.set(x + (a - 0.5) * t * 0.33, 0.49 + 0.43 * t * (1 - t), z + (b - 0.5) * t * 0.32)
        transform.scale.setScalar(simulation.wateringElapsed > 0.47 ? (1 - t) * (0.51 + size * 0.57) : 0)
      } else {
        transform.position.set(T.MathUtils.lerp(origin.x, x, t), T.MathUtils.lerp(origin.y, 0.49, t) + 1.36 * t * (1 - t), T.MathUtils.lerp(origin.z, z, t))
        const scale = progress >= 0 ? 0.52 + size * 0.78 : 0
        transform.scale.set(scale, scale * 1.66, scale)
      }
      transform.updateMatrix()
      droplets.current.setMatrixAt(index, transform.matrix)
    })
    droplets.current.instanceMatrix.needsUpdate = true
  }, -1)
  return <>
    <group ref={robot} position={[simulation.position.x, 0, simulation.position.z]} rotation={[0, simulation.yaw, 0]}>
      <RoundedBox position={[0, 0.30, 0]} args={[0.73, 0.27, 1.03]} radius={0.085} smoothness={3} castShadow>
        <meshStandardMaterial color="#164a34" roughness={0.41} metalness={0.32} />
      </RoundedBox>
      <RoundedBox position={[0, 0.48, -0.024]} args={[0.69, 0.34, 0.95]} radius={0.1} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color="#e5e8e0" roughness={0.36} metalness={0.19} />
      </RoundedBox>
      <RoundedBox position={[0, 0.395, 0.494]} args={[0.53, 0.17, 0.087]} radius={0.035} smoothness={3}>
        <meshStandardMaterial color="#21302b" roughness={0.54} />
      </RoundedBox>
      {[-1, 1].map((side) => <group key={side}>
        <mesh position={[side * 0.16, 0.407, 0.54]}><boxGeometry args={[0.17, 0.026, 0.015]} /><meshStandardMaterial color="#b1ff8e" emissive="#37ff45" emissiveIntensity={2.2} /></mesh>
        <Wheel x={side * wheelTrack} z={0.342} simulation={simulation} />
        <Wheel x={side * wheelTrack} z={-0.342} simulation={simulation} />
        <mesh position={[side * 0.185, 0.673, 0.34]}><cylinderGeometry args={[0.045, 0.05, 0.04, 12]} /><meshStandardMaterial color="#273a32" metalness={0.52} /></mesh>
      </group>)}
      <Logo />
      <mesh position={[0, 0.677, -0.149]} castShadow>
        <cylinderGeometry args={[0.243, 0.251, 0.093, 32]} /><meshStandardMaterial color="#445b57" metalness={0.56} roughness={0.32} />
      </mesh>
      <mesh ref={fill} position={[0, 0.824, -0.149]}>
        <cylinderGeometry args={[0.213, 0.218, 0.204, 32]} />
        <meshPhysicalMaterial color="#239bc8" roughness={0.19} metalness={0.25} transparent opacity={0.71} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.841, -0.149]} renderOrder={1}>
        <cylinderGeometry args={[0.235, 0.235, 0.258, 32, 1, true]} />
        <meshPhysicalMaterial color="#9cdef1" transparent opacity={0.36} roughness={0.1} metalness={0.2} clearcoat={1} side={T.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.978, -0.149]}><cylinderGeometry args={[0.224, 0.235, 0.031, 32]} /><meshStandardMaterial color="#aebdc2" metalness={0.62} roughness={0.29} /></mesh>
      <mesh position={[0, 1.005, -0.149]}><cylinderGeometry args={[0.077, 0.08, 0.035, 20]} /><meshStandardMaterial color="#263c36" /></mesh>
      <mesh position={[0, 0.827, 0.224]} castShadow><cylinderGeometry args={[0.026, 0.04, 0.37, 12]} /><meshStandardMaterial color="#647671" metalness={0.64} /></mesh>
      <RoundedBox position={[0, 1.036, 0.224]} args={[0.22, 0.114, 0.14]} radius={0.03} smoothness={3}>
        <meshStandardMaterial color="#1c2929" roughness={0.32} />
      </RoundedBox>
      <mesh position={[0, 1.035, 0.299]}><sphereGeometry args={[0.037, 16, 12]} /><meshPhysicalMaterial color="#123e52" metalness={0.66} clearcoat={1} /></mesh>
      <mesh position={[0.071, 1.035, 0.302]}><sphereGeometry args={[0.012, 10, 8]} /><meshStandardMaterial color="#7dee72" emissive="#35d653" emissiveIntensity={1.6} /></mesh>
      <group ref={turret} position={[0, 0.74, 0.33]}>
        <mesh><cylinderGeometry args={[0.093, 0.11, 0.08, 16]} /><meshStandardMaterial color="#30433d" metalness={0.45} /></mesh>
        <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.045, 0.064, 0.24, 16]} /><meshStandardMaterial color="#8e9c96" metalness={0.57} /></mesh>
        <group ref={pivot} position={[0, 0.24, 0]}>
          <mesh><sphereGeometry args={[0.076, 16, 12]} /><meshStandardMaterial color="#3b554a" metalness={0.35} /></mesh>
          <mesh position={[0, 0, 0.165]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.044, 0.055, 0.29, 16]} /><meshStandardMaterial color="#b0beb9" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.321]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.058, 0.051, 0.072, 16]} /><meshStandardMaterial color="#1e3d34" metalness={0.45} />
          </mesh>
          <object3D ref={outlet} position={[0, 0, 0.36]} />
        </group>
      </group>
    </group>
    <instancedMesh ref={droplets} args={[undefined, undefined, seeds.length]} frustumCulled={false} visible={false}>
      <sphereGeometry args={[0.014, 6, 5]} /><meshStandardMaterial color="#b9ebff" emissive="#52a0b8" emissiveIntensity={0.57} metalness={0.24} roughness={0.18} transparent opacity={0.83} depthWrite={false} />
    </instancedMesh>
  </>
}
