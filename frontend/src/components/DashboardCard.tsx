import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function Panel({ title, subtitle, icon: Icon, children }: {
  title: string
  subtitle?: string
  icon: LucideIcon
  children?: ReactNode
}) {
  return (
    <section className="panel">
      <header className="panel-header">
        <span className="icon-box"><Icon size={19} aria-hidden="true" /></span>
        <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
      </header>
      {children}
    </section>
  )
}

export function MetricCard({ label, value, detail, icon: Icon, pending }: {
  label: string
  value: string
  detail: string
  icon: LucideIcon
  pending?: boolean
}) {
  return (
    <article className="metric panel">
      <div className="metric-top">
        <span className="icon-box"><Icon size={19} aria-hidden="true" /></span>
        {pending && <span className="status-dot" aria-hidden="true" />}
      </div>
      <h2>{label}</h2>
      <strong className={pending ? 'pending-value' : undefined}>{value}</strong>
      <p>{detail}</p>
    </article>
  )
}
