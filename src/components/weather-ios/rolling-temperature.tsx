// A whole-degree temperature whose digits roll when the number changes:
// "−3°". RollingNumber does the work; this only rounds and adds "°".
//
// countUpOnView: start at 0° and roll to the real value the first time
// the number scrolls into view. The landing previews use this; the
// dashboard won't (there the roll happens when you switch city).

import { RollingNumber } from "@/components/rolling-number"

type RollingTemperatureProps = {
  valueC: number
  countUpOnView?: boolean
  className?: string
}

export function RollingTemperature({ valueC, countUpOnView = false, className = "" }: RollingTemperatureProps) {
  return <RollingNumber value={Math.round(valueC)} suffix="°" countUpOnView={countUpOnView} className={className} />
}
