import type { Step, OilStep } from '../model/chapters'
import { OilChart } from '@/widgets/oil-chart'
import { ChannelsDiagram } from '@/widgets/channels-diagram'
import { GovernanceSlopes } from '@/widgets/governance-slopes'
import { IndicatorBoard } from '@/widgets/indicator-board'
import { LinkShift } from '@/widgets/link-shift'
import { IndicatorAtlas } from '@/widgets/indicator-atlas'
import { FiscalChart } from './fiscal-chart'
import { ReportTimeline } from './report-timeline'

type Props = { step: Exclude<Step, OilStep>; goTo: (id: string) => void }
export default function ChapterGraphic({ step, goTo }: Props) {
  if (step.chapter === 'theory')
    return <ChannelsDiagram state={step.state} onSelect={(id) => goTo('theory-' + id)} />
  if (step.chapter === 'indicators')
    return <IndicatorAtlas state={step.state} onSelect={(id) => goTo('indicators-' + id)} />
  if (step.chapter === 'read') return <OilChart state={step.state} />
  if (step.chapter === 'questions') {
    if (step.graphic === 'method')
      return (
        <IndicatorBoard
          key={step.method}
          state={step.state}
          method={step.method}
          compare={step.compare}
        />
      )
    if (step.graphic === 'shift' || step.graphic === 'check')
      return <LinkShift key={step.state} state={step.state} />
    return step.state === 'report' ? (
      <ReportTimeline />
    ) : (
      <GovernanceSlopes key={step.state} state={step.state} />
    )
  }
  return <FiscalChart state={step.state} />
}
