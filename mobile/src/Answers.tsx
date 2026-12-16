import { useId, useState } from 'react'
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg'
import { TextInput, View, useWindowDimensions } from 'react-native'
import { ArrowUp, BookOpen, Clock3, FileText, NotebookTabs, Orbit, Radio, TrainFront } from './icons'
import type { Answer, DeskEntry, Passage } from './catalog'
import type { SessionNote } from './notes'
import { NoteList } from './Capture'
import { Mark, Row, s, Sheet, Tap, Txt, useTheme, brand } from './ui'

export const answerIcons = { guide: BookOpen, incident: Radio, travel: TrainFront, note: NotebookTabs }

export function Question({ ask, follow = false }: { ask: (text: string) => void; follow?: boolean }) {
  const c = useTheme()
  const { width, fontScale } = useWindowDimensions()
  const [text, setText] = useState('')
  const send = () => {
    ask(text.trim())
    setText('')
  }
  return (
    <View style={[s.row, s.field, { borderColor: c.accent + '99', backgroundColor: c.panel }]}>
      {width >= 360 && fontScale < 1.2 && <Orbit size={22} color={c.accent} />}
      <TextInput
        accessibilityLabel="Question"
        maxLength={240}
        value={text}
        onChangeText={setText}
        onSubmitEditing={send}
        placeholder={follow ? 'Ask another question…' : 'Ask across sources…'}
        returnKeyType="search"
        autoComplete="off"
        style={[s.input, { color: c.text }]}
        placeholderTextColor={c.dim}
      />
      <Tap
        label={text.trim() ? 'Find answer' : 'Show questions'}
        onPress={send}
        style={[s.tap, { width: 44, borderRadius: 14, backgroundColor: c.primary }]}
      >
        <ArrowUp size={22} color="#fff" />
      </Tap>
    </View>
  )
}

export function Suggestions({
  matches,
  answers,
  ask,
  query,
}: {
  matches: readonly SessionNote[]
  answers: DeskEntry[]
  ask: (text: string) => void
  query: string
}) {
  return (
    <>
      <Txt kind="title">Ask</Txt>
      <View style={s.section}>
        <Question ask={ask} />
        {matches.length ? (
          <NoteList notes={matches} />
        ) : query ? (
          <View accessibilityLiveRegion="polite">
            <Txt>No saved answer for “{query}”. Try a question below.</Txt>
          </View>
        ) : (
          <Txt color="muted">
            Search saved examples and session notes on this device. No model request is sent.
          </Txt>
        )}
      </View>
      <View style={s.section}>
        <Txt kind="heading">Try a question</Txt>
        {answers.map(({ data, key }) => (
          <Row
            key={key}
            icon={answerIcons[data.kind]}
            title={data.question}
            subtitle={data.title}
            onPress={() => ask(data.question)}
          />
        ))}
      </View>
    </>
  )
}

function PaymentsPlot() {
  const c = useTheme()
  const id = 'plot' + useId().replace(/[^a-z0-9]/gi, '')
  // The #04 fixture shares this illustrative series with the Storybook.
  const series =
    'M0 63l18 -6 7 4 11 -3 14 6 8 -12 9 7 14 -7 8 4 17 -2 15 -9 8 6 12 -5 7 -17 13 5 11 -11 10 -13H300'
  return (
    <View style={s.compact}>
      <Svg
        width="100%"
        height={82}
        viewBox="0 0 300 82"
        preserveAspectRatio="none"
        accessibilityLabel="Payments pool reaches full capacity at 14:32 UTC"
      >
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop stopColor={c.amber} stopOpacity={0.32} />
            <Stop offset="1" stopColor={c.amber} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path stroke={c.border} d="M0 10H300M0 41H300M0 72H300" />
        <Path d={series + 'V82H0Z'} fill={'url(#' + id + ')'} />
        <Path d={series} fill="none" stroke={c.amber} strokeWidth={2} />
        <Circle cx={182} cy={10} r={4} fill={c.amber} />
      </Svg>
      <View style={s.spread}>
        {['14:29', '14:32', '14:34'].map((time) => (
          <Txt
            key={time}
            kind="mono"
            color="muted"
            style={time === '14:32' ? { marginLeft: '20%' } : undefined}
          >
            {time}
          </Txt>
        ))}
      </View>
    </View>
  )
}

function Timeline({ kind }: { kind: Answer['kind'] }) {
  const c = useTheme()
  const { fontScale } = useWindowDimensions()
  const values =
    kind === 'incident'
      ? [
          ['40 / 40', 'Pool'],
          ['+377 ms', 'Elapsed'],
          ['504', 'Gateway'],
        ]
      : [
          ['7:55', 'Leave'],
          ['8:20', 'Arrive'],
          ['8:40', 'Depart'],
        ]
  return (
    <View style={[s.tile, { borderColor: c.line, backgroundColor: c.panel }]}>
      <View style={fontScale < 1.35 ? s.spread : s.stack}>
        {values.map(([value, label]) => (
          <View key={value} style={s.compact}>
            <Txt kind="label" color={kind === 'incident' ? 'amber' : 'accent'}>
              {value}
            </Txt>
            <Txt kind="small" color="muted">
              {label}
            </Txt>
          </View>
        ))}
      </View>
      {kind === 'incident' && <PaymentsPlot />}
    </View>
  )
}

export function CitedAnswer({
  matches,
  entry,
  query,
  ask,
}: {
  matches: readonly SessionNote[]
  entry: DeskEntry
  query: string
  ask: (text: string) => void
}) {
  const c = useTheme()
  const [source, setSource] = useState<Passage>()
  const { data } = entry
  return (
    <>
      <View
        style={[
          s.tile,
          {
            borderColor: 'transparent',
            backgroundColor: c.soft,
            alignSelf: 'flex-end',
            maxWidth: '87%',
            borderBottomRightRadius: 4,
          },
        ]}
      >
        <Txt>{query}</Txt>
      </View>
      <View style={s.section}>
        <View style={[s.row, s.wrap]}>
          <Mark />
          <Txt kind="label">{brand}</Txt>
          <Txt kind="small" color="muted">
            Saved answer · {entry.host}
          </Txt>
        </View>
        <Txt kind="heading">{data.summary}</Txt>
        {data.kind === 'incident' && (
          <View style={s.row}>
            <Clock3 size={16} color={c.amber} />
            <Txt kind="meta" color="muted">
              INC-248 · Snapshot #04 · UTC
            </Txt>
          </View>
        )}
        {(data.kind === 'incident' || data.kind === 'travel') && <Timeline kind={data.kind} />}
        {data.passages.map((passage, i) => (
          <Tap
            key={passage.title}
            onPress={() => setSource(passage)}
            label={passage.claim + ' Open citation ' + (i + 1)}
            style={[s.row, { minHeight: 44 }]}
          >
            <View style={[s.icon, { width: 30, height: 30, borderRadius: 9, backgroundColor: c.soft }]}>
              <Txt kind="meta" color="accent">
                {i + 1}
              </Txt>
            </View>
            <Txt>{passage.claim}</Txt>
          </Tap>
        ))}
      </View>
      <View style={s.section}>
        <Txt kind="heading">Sources</Txt>
        {data.passages.map((passage, i) => (
          <Row
            key={passage.title}
            icon={FileText}
            color="blue"
            title={i + 1 + ' · ' + passage.title}
            onPress={() => setSource(passage)}
          />
        ))}
        <NoteList notes={matches} />
        <Question ask={ask} follow />
      </View>
      {source && (
        <Sheet title={source.title} close={() => setSource(undefined)}>
          <Txt kind="meta" color="accent">
            {source.location}
          </Txt>
          <Txt>“{source.excerpt}”</Txt>
          <Txt kind="small" color="muted">
            Saved passage · {entry.host} · Sample data
          </Txt>
        </Sheet>
      )}
    </>
  )
}
