import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { WorkoutBlock } from '@shared/types/metrics'

export interface ParsedWorkout {
  name: string
  totalDurationSec: number
  blocks: WorkoutBlock[]
}

function attrNum(attrs: string, name: string, fallback = 0): number {
  const re = new RegExp(`\\b${name}\\s*=\\s*"([^"]+)"`, 'i')
  const m = re.exec(attrs)
  if (!m) return fallback
  const n = Number(m[1])
  return Number.isFinite(n) ? n : fallback
}

function normalizeWorkoutName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\.zwo$/i, '')
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/g, '')
}

/**
 * Zwift のカスタムワークアウトファイル (.zwo / XML) をパースして
 * ブロック一覧と合計時間（秒）を返す。
 */
export function parseZwoXml(xml: string, fallbackName = 'Workout'): ParsedWorkout | null {
  const nameMatch = /<name>([\s\S]*?)<\/name>/i.exec(xml)
  const name = (nameMatch ? nameMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '') || fallbackName

  const workoutBodyMatch = /<workout\b[^>]*>([\s\S]*?)<\/workout>/i.exec(xml)
  if (!workoutBodyMatch) return null
  const body = workoutBodyMatch[1]

  const blocks: WorkoutBlock[] = []
  let cursorSec = 0

  const tagRe = /<(Warmup|Cooldown|Ramp|SteadyState|IntervalsT|FreeRide)\b([^>]*?)\/?>(?:[\s\S]*?<\/\1>)?/gi
  let m: RegExpExecArray | null
  while ((m = tagRe.exec(body)) !== null) {
    const tag = m[1].toLowerCase()
    const attrs = m[2]

    if (tag === 'intervalst') {
      const repeat = Math.max(1, Math.round(attrNum(attrs, 'Repeat', 1)))
      const onDur = Math.max(0, Math.round(attrNum(attrs, 'OnDuration', 0)))
      const offDur = Math.max(0, Math.round(attrNum(attrs, 'OffDuration', 0)))
      const onPower = attrNum(attrs, 'OnPower', 1.0)
      const offPower = attrNum(attrs, 'OffPower', 0.5)
      for (let i = 0; i < repeat; i++) {
        if (onDur > 0) {
          blocks.push({
            startSec: cursorSec,
            durationSec: onDur,
            powerStartRatio: onPower,
            powerEndRatio: onPower,
            type: 'interval_on'
          })
          cursorSec += onDur
        }
        if (offDur > 0) {
          blocks.push({
            startSec: cursorSec,
            durationSec: offDur,
            powerStartRatio: offPower,
            powerEndRatio: offPower,
            type: 'interval_off'
          })
          cursorSec += offDur
        }
      }
      continue
    }

    const duration = Math.max(0, Math.round(attrNum(attrs, 'Duration', 0)))
    if (duration <= 0) continue

    if (tag === 'warmup' || tag === 'cooldown' || tag === 'ramp') {
      const pLow = attrNum(attrs, 'PowerLow', tag === 'cooldown' ? 0.75 : 0.4)
      const pHigh = attrNum(attrs, 'PowerHigh', tag === 'cooldown' ? 0.35 : 0.75)
      blocks.push({
        startSec: cursorSec,
        durationSec: duration,
        powerStartRatio: pLow,
        powerEndRatio: pHigh,
        type: tag === 'cooldown' ? 'cooldown' : 'warmup'
      })
      cursorSec += duration
    } else if (tag === 'steadystate') {
      const p = attrNum(attrs, 'Power', 0.75)
      blocks.push({
        startSec: cursorSec,
        durationSec: duration,
        powerStartRatio: p,
        powerEndRatio: p,
        type: 'steady'
      })
      cursorSec += duration
    } else if (tag === 'freeride') {
      blocks.push({
        startSec: cursorSec,
        durationSec: duration,
        powerStartRatio: 0.55,
        powerEndRatio: 0.55,
        type: 'freeride'
      })
      cursorSec += duration
    }
  }

  if (blocks.length === 0 || cursorSec <= 0) return null
  return { name, totalDurationSec: cursorSec, blocks }
}

function collectZwoFiles(dir: string, out: string[], depth = 0): void {
  if (depth > 3 || !fs.existsSync(dir)) return
  try {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        collectZwoFiles(full, out, depth + 1)
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.zwo')) {
        out.push(full)
      }
    }
  } catch {
    // ignore permission errors
  }
}

/**
 * ローカルの Zwift Workouts フォルダから、Log.txt の SetActiveWorkout(name) に一致する .zwo を検索してパースする。
 */
export function findLocalWorkoutByName(workoutName: string, extraZwiftDir?: string): ParsedWorkout | null {
  const target = workoutName.trim()
  if (!target) return null
  const targetNorm = normalizeWorkoutName(target)

  const searchRoots = new Set<string>()
  if (extraZwiftDir) {
    searchRoots.add(path.join(extraZwiftDir, 'Workouts'))
  }
  const localAppData = process.env.LOCALAPPDATA
  if (localAppData) {
    searchRoots.add(path.join(localAppData, 'Zwift', 'Workouts'))
  }
  searchRoots.add(path.join(os.homedir(), 'Documents', 'Zwift', 'Workouts'))

  const files: string[] = []
  for (const root of searchRoots) {
    collectZwoFiles(root, files)
  }

  let partialCandidate: ParsedWorkout | null = null
  for (const file of files) {
    try {
      const xml = fs.readFileSync(file, 'utf8')
      const baseName = path.basename(file, '.zwo')
      const parsed = parseZwoXml(xml, baseName)
      if (!parsed) continue

      const parsedNorm = normalizeWorkoutName(parsed.name)
      const fileNorm = normalizeWorkoutName(baseName)
      if (
        parsed.name.toLowerCase() === target.toLowerCase() ||
        parsedNorm === targetNorm ||
        fileNorm === targetNorm
      ) {
        return parsed
      }
      if (
        !partialCandidate &&
        targetNorm.length >= 4 &&
        (parsedNorm.includes(targetNorm) || targetNorm.includes(parsedNorm) || fileNorm.includes(targetNorm))
      ) {
        partialCandidate = parsed
      }
    } catch {
      // ignore broken file
    }
  }

  return partialCandidate
}
