import { useState } from 'react'
import { View, useWindowDimensions } from 'react-native'
import {
  ArrowRight,
  Bot,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Clock3,
  Layers3,
  NotebookText,
  NotebookPen,
  PauseCircle,
  Server,
  Sun,
} from './icons'
import { answerIcons, Question } from './Answers'
import { NoteList } from './Capture'
import { canCapture, type SessionNote } from './notes'
import type { AgentEntry, Entry, Scope } from './catalog'
import { Action, brand, Orbit, Row, s, Sheet, Tap, Txt, useTheme } from './ui'

type Reader = { records: Entry[]; open: (item: Entry) => void }

function RecordRow({ item, open }: { item: Entry; open: Reader['open'] }) {
  if (item.service === 'agent')
    return (
      <Row
        icon={Bot}
        color="green"
        title={item.data.title}
        subtitle={item.data.agent + ' · Run #' + item.data.id + ' · ' + item.data.state}
        onPress={() => open(item)}
      />
    )
  const { data } = item
  return (
    <Row
      icon={answerIcons[data.kind]}
      title={data.title}
      color={data.kind === 'incident' ? 'blue' : 'accent'}
      subtitle={
        data.kind === 'incident'
          ? 'War Room · INC-248'
          : 'Saved answer · ' + data.passages.length + ' sources'
      }
      onPress={() => open(item)}
    />
  )
}

function MorningBrief({ records, open, close }: Reader & { close: () => void }) {
  const c = useTheme()
  return (
    <Sheet title="Morning brief" close={close}>
      {records.map((item) => (
        <Tap
          key={item.key}
          onPress={() => open(item)}
          style={[s.tile, { borderColor: c.border, backgroundColor: c.bg }]}
        >
          <View style={s.spread}>
            <Txt kind="meta" color={item.service === 'desk' ? 'accent' : 'green'}>
              {item.service === 'agent' ? item.data.agent + ' · Run #' + item.data.id : item.data.title}
            </Txt>
            <ArrowRight size={16} color={c.dim} />
          </View>
          <Txt>{item.data.summary}</Txt>
        </Tap>
      ))}
    </Sheet>
  )
}

export function Home({
  records,
  scope,
  open,
  ask,
  spaces,
  agents,
  capture,
}: Reader & {
  scope: Scope
  ask: (question: string) => void
  spaces: () => void
  agents: () => void
  capture: () => void
}) {
  const [brief, showBrief] = useState(false)
  const c = useTheme()
  const { height, width, fontScale } = useWindowDimensions()
  const compact = width <= 359 || height <= 710
  const paused = records.find((e) => e.service === 'agent' && e.data.state === 'Paused')
  return (
    <>
      <View style={[s.hero, { minHeight: compact ? 98 : 126 }]}>
        {fontScale <= 1.2 && (
          <View style={s.orbit} pointerEvents="none">
            <Orbit size={compact ? 110 : 142} />
          </View>
        )}
        <Tap
          label="Switch space"
          onPress={spaces}
          style={[s.row, { gap: 4, alignSelf: 'flex-start', minHeight: 44 }]}
        >
          <Txt kind="label" color="accent">
            {scope.space}
          </Txt>
          <ChevronRight color={c.accent} size={15} />
        </Tap>
        <Txt kind="title" style={{ fontSize: 32, lineHeight: 40, marginBottom: 10 }}>
          Hi, Chris.
        </Txt>
      </View>
      <View style={s.stack}>
        {scope.mode === 'agent' ? (
          <Action title="View agents" onPress={agents} icon={Bot} />
        ) : (
          <Question ask={ask} />
        )}
        <View
          style={[
            s.row,
            { gap: 8 },
            fontScale > 1.25 ? { flexDirection: 'column', alignItems: 'stretch' } : {},
          ]}
        >
          {[
            { title: 'Morning brief', icon: Sun, onPress: () => showBrief(true) },
            ...(canCapture(scope) ? [{ title: 'Capture', icon: NotebookPen, onPress: capture }] : []),
            ...(scope.mode === 'both' ? [{ title: 'Agents', icon: Bot, onPress: agents }] : []),
          ].map(({ title, icon: Icon, onPress }) => (
            <Tap
              key={title}
              label={title}
              onPress={onPress}
              style={[
                s.tap,
                fontScale > 1.25 ? s.row : s.flex,
                { backgroundColor: c.soft, borderRadius: 13, gap: 6, paddingVertical: 10 },
              ]}
            >
              <Icon size={19} color={c.accent} />
              <Txt kind="small" color="accent">
                {title}
              </Txt>
            </Tap>
          ))}
        </View>
      </View>
      {paused?.service === 'agent' && (
        <View style={s.section}>
          <Txt kind="heading">Needs attention</Txt>
          <Tap
            onPress={() => open(paused)}
            style={[s.tile, { borderColor: c.amber + '66', backgroundColor: c.amber + '0e' }]}
          >
            <View style={s.row}>
              <PauseCircle size={18} color={c.amber} />
              <Txt kind="meta" color="amber">
                Paused for desktop review
              </Txt>
            </View>
            <View style={s.spread}>
              <Txt kind="heading">{paused.data.title}</Txt>
              <ChevronRight color={c.amber} size={19} />
            </View>
            <Txt kind="meta" color="muted">
              {paused.data.agent} · GrokPtah · Run #{paused.data.id}
            </Txt>
          </Tap>
        </View>
      )}
      <View style={s.section}>
        <Txt kind="heading">Jump back in</Txt>
        {records
          .filter((item) => item !== paused)
          .slice(0, 2)
          .map((item) => (
            <RecordRow key={item.key} item={item} open={open} />
          ))}
      </View>
      {brief && <MorningBrief records={records} open={open} close={() => showBrief(false)} />}
    </>
  )
}

export function AgentList({ records, open }: Reader) {
  return (
    <>
      <Txt kind="title">Agents</Txt>
      <View style={s.section}>
        <Txt color="muted">GrokPtah · Saved run activity</Txt>
        {records.map(
          (item) =>
            item.service === 'agent' && (
              <Row
                key={item.key}
                icon={Bot}
                title={item.data.agent + ' · #' + item.data.id}
                subtitle={item.data.title}
                color="green"
                onPress={() => open(item)}
                trailing={
                  <Txt color={item.data.state === 'Paused' ? 'amber' : 'green'} kind="small">
                    {item.data.state}
                  </Txt>
                }
              />
            ),
        )}
      </View>
    </>
  )
}

export function RunDetail({ entry }: { entry: AgentEntry }) {
  const c = useTheme()
  const { data } = entry
  const count = data.steps.filter((step) => step.time).length
  const color = data.state === 'Paused' ? 'amber' : 'green'
  return (
    <>
      <Txt kind="meta" color="green">
        GrokPtah · Run #{data.id}
      </Txt>
      <Txt kind="title">{data.agent}</Txt>
      <View style={s.row}>
        <Server size={15} color={c.muted} />
        <Txt kind="meta" color="muted">
          {entry.host} · Saved snapshot
        </Txt>
      </View>
      <View style={s.section}>
        <View style={[s.tile, { backgroundColor: c.panel, borderColor: c.border, gap: 14 }]}>
          <Txt kind="meta" color={color}>
            {data.state}
          </Txt>
          <Txt kind="heading">{data.title}</Txt>
          <View style={[s.row, { gap: 5 }]}>
            {data.steps.map((step) => (
              <View
                key={step.label}
                style={[
                  s.flex,
                  { height: 5, borderRadius: 5, backgroundColor: step.time ? c.green : c.border },
                ]}
              />
            ))}
          </View>
          <Txt kind="meta" color="muted">
            {count} of {data.steps.length} steps complete
          </Txt>
        </View>
        <Txt>{data.summary}</Txt>
      </View>
      <View style={s.section}>
        <View style={s.spread}>
          <Txt kind="heading">Run activity</Txt>
          <Txt kind="meta" color="muted">
            UTC
          </Txt>
        </View>
        {data.steps.map((step, index) => {
          const current = index === count
          const Icon = step.time ? CircleCheck : current ? Clock3 : CircleDashed
          return (
            <View key={step.label} style={[s.row, { minHeight: 40 }]}>
              <Icon size={20} color={step.time ? c.green : current ? c[color] : c.dim} />
              <View style={s.flex}>
                <Txt color={step.time || current ? 'text' : 'muted'}>{step.label}</Txt>
              </View>
              <Txt kind="mono" color="muted">
                {step.time ?? '—'}
              </Txt>
            </View>
          )
        })}
        <Txt kind="meta" color="muted">
          Read-only demo · Times reflect the last saved event.
        </Txt>
      </View>
    </>
  )
}

export function InboxScreen({
  records,
  open,
  scope,
  notes,
}: Reader & { scope: Scope; notes: readonly SessionNote[] }) {
  const c = useTheme()
  const [filter, setFilter] = useState<Scope['mode']>('both')
  const visible = records.filter((item) => filter === 'both' || item.service === filter)
  return (
    <>
      <Txt kind="meta" color="accent">
        {scope.space}
      </Txt>
      <Txt kind="title">Inbox</Txt>
      <View style={s.section}>
        {scope.mode === 'both' && (
          <View style={[s.row, { gap: 4, backgroundColor: c.panel, borderRadius: 14, padding: 4 }]}>
            {(
              [
                ['both', 'All', Layers3],
                ['desk', 'Answers', NotebookText],
                ['agent', 'Agents', Bot],
              ] as const
            ).map(([key, name, Icon]) => (
              <Tap
                selected={filter === key}
                key={key}
                onPress={() => setFilter(key)}
                style={[
                  s.flex,
                  s.tap,
                  {
                    gap: 4,
                    backgroundColor: filter === key ? c.soft : c.panel,
                    borderRadius: 10,
                    paddingVertical: 8,
                  },
                ]}
              >
                <Icon size={18} color={filter === key ? c.accent : c.muted} />
                <Txt kind="meta" color={filter === key ? 'accent' : 'muted'}>
                  {name}
                </Txt>
              </Tap>
            ))}
          </View>
        )}
        {filter === 'both' && <NoteList notes={notes} />}
        <Txt kind="meta" color="muted">
          {visible.length} saved {visible.length === 1 ? 'update' : 'updates'} ·{' '}
          {scope.mode === 'desk' ? brand : scope.mode === 'agent' ? 'GrokPtah' : 'Both services'}
        </Txt>
        {visible.map((item) => (
          <RecordRow key={item.key} item={item} open={open} />
        ))}
      </View>
    </>
  )
}
