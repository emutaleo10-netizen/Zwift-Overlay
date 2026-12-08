import { useMemo } from 'react'
import { getZone } from '@shared/zones'
import { fmtDuration } from '@renderer/lib/format'
import { useAppStore } from '@renderer/stores/appStore'
import { scaledFont, WidgetShell, type WidgetProps } from './WidgetShell'

const W = 600
const H = 130
const PAD_L = 2
const PAD_R = 4
const PAD_T = 8
const PAD_B = 8
const PLOT_W = W - PAD_L - PAD_R
const PLOT_H = H - PAD_T - PAD_B

function ratioToZoneColor(ratio: number): string {
  return getZone(ratio * 100, 100)?.color ?? '#9ca3af'
}

/**
 * ワークアウトの全ブロック（ゾーンカラー）と実測パワー＆心拍グラフを重ねて表示するウィジェット。
 * - 通常時はカスタムワークアウト（.zwo）実行中のみ自動表示し、終了・中断時に自動で非表示になる。
 * - 縦軸のワット数ラベルは SVG 外の HTML レイヤーに配置し、どのアスペクト比でも文字が潰れないようにしている。
 */
export function WorkoutGraphWidget({ config, metrics, settings }: WidgetProps): React.JSX.Element {
  const ftp = settings.athlete.ftp > 0 ? settings.athlete.ftp : 200
  const workout = metrics?.workout ?? null
  const history = metrics?.powerHrHistory ?? []
  const editing = useAppStore((s) => s.mode === 'edit')

  const graph = useMemo(() => {
    const hasWorkout = workout !== null && workout.blocks.length > 0 && workout.totalDurationSec > 0
    const maxHistPower = history.reduce((m, p) => Math.max(m, p.power), 0)
    const maxBlockPower = hasWorkout
      ? workout.blocks.reduce((m, b) => Math.max(m, Math.max(b.powerStartRatio, b.powerEndRatio) * ftp), 0)
      : 0
    const yMax = Math.max(ftp * 1.4, maxBlockPower * 1.15, maxHistPower * 1.1, 300)
    const totalSec = hasWorkout
      ? workout.totalDurationSec
      : Math.max(300, history.length > 0 ? history[history.length - 1].elapsedSec : 300)

    const toX = (sec: number): number => PAD_L + Math.max(0, Math.min(1, sec / Math.max(1, totalSec))) * PLOT_W
    const toY = (watts: number): number => PAD_T + (1 - Math.max(0, Math.min(1, watts / yMax))) * PLOT_H
    const toHrY = (hr: number): number => {
      const hrMin = 80
      const hrMax = 200
      const norm = Math.max(0, Math.min(1, (hr - hrMin) / (hrMax - hrMin)))
      return PAD_T + (1 - norm) * PLOT_H
    }

    const blockShapes = hasWorkout
      ? workout.blocks.map((b, idx) => {
          const x0 = toX(b.startSec)
          const x1 = Math.max(x0 + 1.2, toX(b.startSec + b.durationSec) - 1)
          const yStart = toY(b.powerStartRatio * ftp)
          const yEnd = toY(b.powerEndRatio * ftp)
          const yBase = PAD_T + PLOT_H
          const avgRatio = (b.powerStartRatio + b.powerEndRatio) / 2
          const color = b.type === 'freeride' ? '#64748b' : ratioToZoneColor(avgRatio)
          const pts = `${x0.toFixed(1)},${yBase.toFixed(1)} ${x0.toFixed(1)},${yStart.toFixed(1)} ${x1.toFixed(1)},${yEnd.toFixed(1)} ${x1.toFixed(1)},${yBase.toFixed(1)}`
          return { key: idx, pts, color }
        })
      : []

    let currentBlockInfo: { targetW: number; remainMs: number } | null = null
    if (hasWorkout) {
      const cur = workout.blocks.find(
        (b) => workout.elapsedSec >= b.startSec && workout.elapsedSec < b.startSec + b.durationSec
      )
      if (cur) {
        const frac = cur.durationSec > 0 ? (workout.elapsedSec - cur.startSec) / cur.durationSec : 0
        const ratio = cur.powerStartRatio + (cur.powerEndRatio - cur.powerStartRatio) * frac
        currentBlockInfo = {
          targetW: Math.round(ratio * ftp),
          remainMs: Math.max(0, (cur.startSec + cur.durationSec - workout.elapsedSec) * 1000)
        }
      }
    }

    const powerPts: string[] = []
    const hrPts: string[] = []
    for (const pt of history) {
      const x = toX(pt.elapsedSec)
      powerPts.push(`${x.toFixed(1)},${toY(pt.power).toFixed(1)}`)
      if (pt.heartRate != null && pt.heartRate > 0) {
        hrPts.push(`${x.toFixed(1)},${toHrY(pt.heartRate).toFixed(1)}`)
      }
    }

    const ftpY = toY(ftp)
    const curX = hasWorkout ? toX(workout.elapsedSec) : null
    const gridWatts = [100, 200, 300, 400, 500].filter((w) => w < yMax * 0.95)
    const gridTicks = gridWatts.map((w) => {
      const y = toY(w)
      return { watts: w, y, topPct: (y / H) * 100 }
    })

    return {
      hasWorkout,
      blockShapes,
      currentBlockInfo,
      powerLine: powerPts.length >= 2 ? `M ${powerPts.join(' L ')}` : '',
      hrLine: hrPts.length >= 2 ? `M ${hrPts.join(' L ')}` : '',
      ftpY,
      curX,
      gridTicks
    }
  }, [ftp, history, workout])

  return (
    <WidgetShell config={config}>
      <div className="flex h-full w-full flex-col px-2.5 py-1.5">
        {/* ヘッダー行：ワークアウト名 & 現在ブロック目標パワー / 残り時間 */}
        <div className="flex items-center justify-between gap-2 pb-1 leading-none">
          <span
            className="truncate font-bold text-white/90"
            style={{ fontSize: scaledFont(config, 9.5, 11) }}
          >
            {config.customLabel?.trim() ||
              (graph.hasWorkout
                ? workout!.name
                : editing
                  ? 'Workout Graph (Auto-shown during custom workout)'
                  : 'Workout')}
          </span>
          <div className="flex shrink-0 items-center gap-3 tabular-nums" style={{ fontSize: scaledFont(config, 8.8, 10) }}>
            {graph.currentBlockInfo && (
              <span className="font-bold text-amber-300">
                Target {graph.currentBlockInfo.targetW}W · {fmtDuration(graph.currentBlockInfo.remainMs)}
              </span>
            )}
            <span className="font-semibold text-white/70">FTP {ftp}W</span>
          </div>
        </div>

        {/* 縦軸ラベル（HTML層：アスペクト比で潰れない） + メイングラフ SVG */}
        <div className="flex min-h-0 flex-1 items-stretch gap-1">
          <div className="relative w-7 shrink-0 select-none">
            {graph.gridTicks.map((t) => (
              <span
                key={t.watts}
                className="absolute right-0.5 -translate-y-1/2 text-[10px] leading-none font-semibold text-white/50 tabular-nums"
                style={{ top: `${t.topPct.toFixed(2)}%` }}
              >
                {t.watts}
              </span>
            ))}
          </div>

          <div className="relative min-h-0 flex-1">
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full">
              {/* 横グリッド線 */}
              {graph.gridTicks.map((t) => (
                <line
                  key={t.watts}
                  x1={PAD_L}
                  y1={t.y}
                  x2={W - PAD_R}
                  y2={t.y}
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ))}

              {/* ワークアウト目標ブロック（ゾーンカラー） */}
              {graph.blockShapes.map((b) => (
                <polygon key={b.key} points={b.pts} fill={b.color} fillOpacity="0.68" />
              ))}

              {/* FTP 水平ライン */}
              <line
                x1={PAD_L}
                y1={graph.ftpY}
                x2={W - PAD_R}
                y2={graph.ftpY}
                stroke="rgba(255,255,255,0.75)"
                strokeWidth="1.2"
                strokeDasharray="4 3"
                vectorEffect="non-scaling-stroke"
              />

              {/* 実測心拍ライン（赤） */}
              {graph.hrLine && (
                <path
                  d={graph.hrLine}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {/* 実測パワーライン（白・高視認性） */}
              {graph.powerLine && (
                <path
                  d={graph.powerLine}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {/* ワークアウト現在位置のオレンジ縦ライン */}
              {graph.curX !== null && (
                <line
                  x1={graph.curX}
                  y1={PAD_T}
                  x2={graph.curX}
                  y2={PAD_T + PLOT_H}
                  stroke="#f97316"
                  strokeWidth="2.6"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>
          </div>
        </div>
      </div>
    </WidgetShell>
  )
}
