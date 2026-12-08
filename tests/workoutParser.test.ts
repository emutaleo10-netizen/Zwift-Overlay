import { describe, expect, it } from 'vitest'
import { parseZwoXml } from '../src/main/data/workoutParser'

const SAMPLE_ZWO = `
<workout_file>
  <name>3x15 Criss Cross</name>
  <workout>
    <Warmup Duration="420" PowerLow="0.25" PowerHigh="0.75" pace="0"/>
    <IntervalsT Repeat="2" OnDuration="30" OffDuration="120" OnPower="1.20" OffPower="0.90" pace="0"/>
    <SteadyState Duration="300" Power="0.65" pace="0"/>
    <Cooldown Duration="420" PowerLow="0.75" PowerHigh="0.25" pace="0"/>
  </workout>
</workout_file>
`

describe('parseZwoXml', () => {
  it('.zwo XML からワークアウト名・全ブロック・合計時間を正確にパースできる', () => {
    const parsed = parseZwoXml(SAMPLE_ZWO)
    expect(parsed).not.toBeNull()
    expect(parsed!.name).toBe('3x15 Criss Cross')
    // Warmup(1) + IntervalsT(2*2=4) + SteadyState(1) + Cooldown(1) = 7 blocks
    expect(parsed!.blocks).toHaveLength(7)
    expect(parsed!.totalDurationSec).toBe(420 + (30 + 120) * 2 + 300 + 420)
    expect(parsed!.blocks[0]).toMatchObject({
      startSec: 0,
      durationSec: 420,
      powerStartRatio: 0.25,
      powerEndRatio: 0.75,
      type: 'warmup'
    })
    expect(parsed!.blocks[1]).toMatchObject({
      startSec: 420,
      durationSec: 30,
      powerStartRatio: 1.2,
      type: 'interval_on'
    })
  })
})
