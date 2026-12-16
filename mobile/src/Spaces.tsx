import { useEffect, useRef, useState } from 'react'
import { TextInput, View, useWindowDimensions } from 'react-native'
import { fetch } from 'expo/fetch'
import {
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  Check,
  CircleCheck,
  CircleDashed,
  Layers3,
  LockKeyhole,
  RadioTower,
  Server,
  Settings2,
  UserRound,
} from './icons'
import type { Entry, Mode, Scope } from './catalog'
import { checkHealth, healthEndpoint } from './health'
import { Action, Mark, Orbit, Row, s, Tap, Txt, useTheme, brand } from './ui'

const choices = [
  { mode: 'desk', name: brand, summary: 'Ask questions and check the sources.' },
  { mode: 'agent', name: 'GrokPtah', summary: 'Follow agents and inspect run activity.' },
  { mode: 'both', name: 'Both services', summary: 'See answers and agents in one inbox.' },
] as const

export function Welcome({
  mode,
  choose,
  cancel,
}: {
  mode?: Mode
  choose: (mode: Mode) => void
  cancel?: () => void
}) {
  const [selection, setSelection] = useState<Mode | undefined>(mode)
  const c = useTheme()
  const { width, height, fontScale } = useWindowDimensions()
  const compact = width <= 359 || height < 710
  return (
    <>
      <View style={[s.hero, { minHeight: compact ? 95 : 136 }]}>
        {fontScale <= 1.2 && (
          <View pointerEvents="none" style={s.orbit}>
            <Orbit size={compact ? 108 : 142} />
          </View>
        )}
        <Txt kind="meta" color="accent">
          COMPANION
        </Txt>
        <Txt kind="title" style={{ fontSize: compact ? 28 : 32, lineHeight: compact ? 32 : 38 }}>
          Choose your{'\n'}services
        </Txt>
      </View>
      <Txt color="muted">
        Explore a sample workspace on this device. You can change services later in Spaces.
      </Txt>
      <View style={s.section}>
        {choices.map(({ mode: key, name, summary }) => {
          const selected = selection === key
          return (
            <Tap
              key={key}
              selected={selected}
              label={name}
              onPress={() => setSelection(key)}
              style={[
                s.tile,
                s.row,
                {
                  minHeight: compact ? 82 : 90,
                  borderColor: selected ? c.accent : c.border,
                  backgroundColor: selected ? c.soft : c.panel,
                },
              ]}
            >
              {key === 'both' ? <Layers3 size={28} color={c.accent} /> : <Mark agent={key === 'agent'} />}
              <View style={[s.flex, s.compact]}>
                <Txt kind="label">{name}</Txt>
                <Txt kind="meta" color="muted">
                  {summary}
                </Txt>
              </View>
              {selected ? (
                <CircleCheck color={c.accent} size={21} />
              ) : (
                <CircleDashed color={c.dim} size={21} />
              )}
            </Tap>
          )
        })}
      </View>
      <View style={s.section}>
        <Action
          title={mode ? 'Apply selection' : 'Explore demo'}
          icon={ArrowRight}
          disabled={!selection}
          onPress={() => selection && choose(selection)}
        />
        {cancel && <Action quiet title="Cancel" onPress={cancel} />}
        <View style={[s.row, { justifyContent: 'center' }]}>
          <LockKeyhole color={c.muted} size={15} />
          <Txt kind="meta" color="muted">
            Read-only samples · No sign-in
          </Txt>
        </View>
      </View>
    </>
  )
}

const results = {
  checking: 'Checking the public health endpoint…',
  compatible: 'The endpoint reported cd.v1. This demo still uses sample data.',
  unsupported: 'The response did not match this app’s product and protocol.',
  unavailable: 'Could not read health. Check the origin, certificate and browser permissions.',
}

function CheckHost() {
  const c = useTheme()
  const [address, setAddress] = useState('')
  const [result, setResult] = useState<keyof typeof results>()
  const active = useRef<AbortController | null>(null)
  useEffect(() => () => active.current?.abort(), [])
  const endpoint = healthEndpoint(address)
  async function check() {
    if (!endpoint || active.current) return
    const controller = new AbortController()
    active.current = controller
    setResult('checking')
    const timer = setTimeout(() => controller.abort(), 5000)
    const outcome = await checkHealth(address, brand, fetch, controller.signal)
    clearTimeout(timer)
    active.current = null
    setResult(outcome)
  }
  return (
    <View style={s.section}>
      <Txt kind="heading">Check a {brand} host</Txt>
      <Txt color="muted" kind="meta">
        Optional. Send one public health request to your HTTPS server. No sign-in, search or pairing.
      </Txt>
      <TextInput
        accessibilityLabel="HTTPS server origin"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        value={address}
        editable={result !== 'checking'}
        autoComplete="off"
        maxLength={255}
        onChangeText={(value) => {
          setAddress(value)
          setResult(undefined)
        }}
        placeholder="https://host.example"
        placeholderTextColor={c.dim}
        style={[
          s.field,
          { color: c.text, borderColor: c.border, backgroundColor: c.panel, minHeight: 48, fontSize: 16 },
        ]}
      />
      {address.length > 0 && (
        <Txt color={endpoint ? 'muted' : 'amber'} kind="mono">
          {endpoint ? 'GET ' + endpoint : 'Use only an HTTPS origin, without a path, credentials or query.'}
        </Txt>
      )}
      <Action
        title="Check compatibility"
        quiet
        icon={RadioTower}
        disabled={!endpoint || result === 'checking'}
        onPress={check}
      />
      {result && (
        <View accessibilityLiveRegion="polite">
          <Txt color="muted">{results[result]}</Txt>
        </View>
      )}
    </View>
  )
}

export function Spaces({
  scope,
  records,
  select,
  configure,
}: {
  scope: Scope
  records: Entry[]
  select: (next: Scope) => void
  configure: () => void
}) {
  const c = useTheme()
  const [showProbe, setShowProbe] = useState(false)
  const hosts = new Map(records.map((e) => [e.service, e.host]))
  return (
    <>
      <Txt kind="title">Spaces</Txt>
      <View style={s.section}>
        {(['Engineering', 'Personal'] as const).map((space) => (
          <Row
            key={space}
            icon={space === 'Engineering' ? BriefcaseBusiness : UserRound}
            title={space}
            selected={space === scope.space}
            onPress={() => select({ ...scope, space })}
            trailing={space === scope.space && <Check color={c.accent} size={20} />}
          />
        ))}
        <View style={s.row}>
          <LockKeyhole color={c.green} size={16} />
          <Txt kind="meta" color="muted">
            Changing spaces clears the open question, sources and run details.
          </Txt>
        </View>
      </View>
      <View style={s.section}>
        <Txt kind="heading">Sample devices</Txt>
        {[...hosts].map(([service, host]) => (
          <View key={service} style={[s.tile, s.row, { borderColor: c.line, backgroundColor: c.panel }]}>
            {service === 'desk' ? <Server size={20} color={c.blue} /> : <Bot size={20} color={c.green} />}
            <View style={s.flex}>
              <Txt kind="label">{host}</Txt>
              <Txt kind="meta" color="muted">
                {service === 'desk' ? brand + ' · Answers' : 'GrokPtah · Activity'}
              </Txt>
            </View>
          </View>
        ))}
        <Action title="Change services" quiet icon={Settings2} onPress={configure} />
        {scope.mode !== 'agent' && !showProbe && (
          <Action title="Check a host" quiet icon={RadioTower} onPress={() => setShowProbe(true)} />
        )}
      </View>
      {scope.mode !== 'agent' && showProbe && <CheckHost />}
    </>
  )
}
