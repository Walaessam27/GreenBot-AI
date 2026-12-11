import { useSyncExternalStore } from 'react'
import { ChevronRight, House, Leaf, Network, Waypoints } from 'lucide-react'
import { Annealing } from './pages/Annealing'
import { Greenhouse } from './pages/Greenhouse'
import { Perceptron } from './pages/Perceptron'
import { ModelProvider } from './state/model'
import { useModel } from './state/useModel'

const navigation = [
  { id: '#perceptron', label: 'Perceptron', icon: Network },
  { id: '#simulated-annealing', label: 'Simulated Annealing', icon: Waypoints },
  { id: '#greenhouse', label: '3D Greenhouse', icon: House },
]

function subscribe(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function Dashboard() {
  const { connection } = useModel()
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const current = navigation.find(({ id }) => id === hash) ?? navigation[0]

  return (
    <div className={current.id === '#greenhouse' ? 'app-shell greenhouse-shell' : 'app-shell'}>
      <a className="skip-link" href="#main-content" onClick={(event) => {
        event.preventDefault()
        document.getElementById('main-content')?.focus()
      }}>Skip to content</a>
      <aside className="sidebar">
        <a className="brand" href="#perceptron">
          <span className="brand-icon"><Leaf size={23} aria-hidden="true" /></span>
          <span><strong>GreenBot AI</strong><small>Intelligent greenhouse watering robot</small></span>
        </a>
        <nav aria-label="Models">
          <span className="nav-label">Models</span>
          {navigation.map(({ id, label, icon: Icon }) => (
            <a href={id} key={id} aria-current={current.id === id ? 'page' : undefined}>
              <Icon size={18} aria-hidden="true" />{label}<ChevronRight className="nav-chevron" size={15} aria-hidden="true" />
            </a>
          ))}
        </nav>
      </aside>

      <div className="app-content">
        <header className="topbar">
          <div className="breadcrumb">Models <ChevronRight size={14} aria-hidden="true" /> <strong>{current.label}</strong></div>
          <span className="connection"><i className={connection === 'online' ? 'configured' : undefined} />{connection === 'online' ? 'API connected' : connection === 'checking' ? 'Connecting to API…' : 'API offline'}</span>
        </header>
        <main id="main-content" tabIndex={-1}>
          <div hidden={current.id !== '#perceptron'}><Perceptron /></div>
          {current.id === '#simulated-annealing' && <Annealing />}
          {current.id === '#greenhouse' && <Greenhouse />}
        </main>
      </div>
    </div>
  )
}

export default function App() {
  return <ModelProvider><Dashboard /></ModelProvider>
}
