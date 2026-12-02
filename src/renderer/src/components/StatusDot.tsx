import { getStrings } from '@shared/i18n'
import type { SourceStatus } from '@shared/types/metrics'
import { useAppStore } from '@renderer/stores/appStore'

const COLORS: Record<SourceStatus['state'], string> = {
  idle: 'bg-gray-400',
  connecting: 'bg-yellow-400 animate-pulse',
  connected: 'bg-emerald-400',
  error: 'bg-red-500',
  stopped: 'bg-gray-500'
}

export function StatusDot({ status, label }: { status: SourceStatus; label?: string }): React.JSX.Element {
  const lang = useAppStore((s) => s.settings?.overlay.language)
  const text = getStrings(lang).statusText
  return (
    <span className="inline-flex items-center gap-1.5 text-white/80" title={status.state === 'error' ? status.message : undefined}>
      <span className={`h-2 w-2 rounded-full ${COLORS[status.state]}`} />
      {label ? `${label}: ` : ''}
      {text[status.state]}
    </span>
  )
}
