import { useEffect } from 'react'
import { getStrings } from '@shared/i18n'
import type { AppLanguage } from '@shared/types/settings'
import { useAppStore } from '@renderer/stores/appStore'
import { AthleteSection } from './AthleteSection'
import { DataSourceSection, OverlaySection } from './OverlaySection'
import { ShortcutsSection } from './ShortcutsSection'
import { WidgetsSection } from './WidgetsSection'

export function SettingsApp(): React.JSX.Element {
  const { settings, metrics, shortcutStatus, connect, updateSettings } = useAppStore()
  useEffect(() => connect(), [connect])

  const lang: AppLanguage = settings?.overlay.language ?? 'ja'
  const t = getStrings(lang)

  if (!settings) {
    return <div className="flex h-full items-center justify-center text-white/50">{t.loading}</div>
  }

  return (
    <div className="h-full overflow-y-auto">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0b0f17]/90 px-8 py-4 backdrop-blur">
        <h1 className="text-lg font-bold text-white">
          Zwift Overlay <span className="font-normal text-white/40">{t.settingsHeaderSuffix}</span>
        </h1>
        <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-black/40 p-1 text-xs">
          <button
            type="button"
            onClick={() => void updateSettings({ overlay: { language: 'ja' } })}
            className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
              lang === 'ja' ? 'bg-orange-500 text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            日本語
          </button>
          <button
            type="button"
            onClick={() => void updateSettings({ overlay: { language: 'en' } })}
            className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
              lang === 'en' ? 'bg-orange-500 text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            English
          </button>
        </div>
      </header>
      <main className="mx-auto flex max-w-5xl flex-col gap-5 px-8 py-6">
        <AthleteSection athlete={settings.athlete} />
        <OverlaySection settings={settings} />
        <WidgetsSection widgets={settings.widgets} />
        <ShortcutsSection shortcuts={settings.shortcuts} status={shortcutStatus} />
        <DataSourceSection settings={settings} metrics={metrics} />
      </main>
    </div>
  )
}
