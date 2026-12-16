import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { ArrowLeft, Bot, House, Inbox, Layers3, MessageCircle, Moon, Settings2, Sun } from './icons'
import { useFonts } from 'expo-font'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { AgentList, Home, InboxScreen, RunDetail } from './Activity'
import { CitedAnswer, Suggestions } from './Answers'
import { Spaces, Welcome } from './Spaces'
import { Hosted, isHosted } from './Hosted'
import { Capture } from './Capture'
import { canCapture, noteMatches, saveReviewedNote, visibleNotes, type SessionNote } from './notes'
import { findAnswer, readCatalog, type Entry, type Mode, type Scope } from './catalog'
import { fixtures } from './fixtures'
import { Action, Mark, s, Tap, Theme, Txt, useTheme, brand, dark, light } from './ui'

const tabs = [
  { title: 'Home', icon: House },
  { title: 'Ask', icon: MessageCircle },
  { title: 'Agents', icon: Bot },
  { title: 'Inbox', icon: Inbox },
  { title: 'Spaces', icon: Layers3 },
] as const
type Tab = (typeof tabs)[number]['title']
type Detail = { key: string; query?: string }
type Route = { tab: Tab; detail?: Detail; configure?: boolean; capture?: boolean; missing?: string }

const layout = StyleSheet.create({
  frame: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  header: { minHeight: 58, borderBottomWidth: 1, paddingHorizontal: 16 },
  nav: { minHeight: 72, paddingHorizontal: 5, paddingVertical: 8, borderTopWidth: 1, flexDirection: 'row' },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 3 },
  navDot: { height: 4, width: 4, position: 'absolute', borderRadius: 4, bottom: -4 },
  page: { paddingTop: 20, paddingBottom: 28 },
})

function Workspace({
  scope,
  changeScope,
  initialTab,
  toggleTheme,
  notes,
  confirmNote,
}: {
  scope?: Scope
  changeScope: (scope: Scope, tab: Tab) => void
  initialTab: Tab
  toggleTheme: () => void
  notes: readonly SessionNote[]
  confirmNote: (note: SessionNote) => void
}) {
  const c = useTheme()
  const { width, fontScale } = useWindowDimensions()
  const narrow = width <= 359 || fontScale >= 1.3
  const [route, setRoute] = useState<Route>({ tab: initialTab })
  const { tab, detail, configure, missing, capture } = route
  const matches = noteMatches(notes, missing ?? detail?.query ?? '')
  const records = useMemo(() => (scope ? readCatalog(scope, fixtures) : []), [scope])
  const item = detail && records.find((record) => record.key === detail.key)
  const showServiceSelection = !scope || configure
  const activeTab: Tab = detail ? (item?.service === 'agent' ? 'Agents' : 'Ask') : tab
  const back = () => setRoute({ tab })
  const canBack = !!(detail || configure || capture || missing)
  useEffect(() => {
    if (Platform.OS !== 'android' || !canBack) return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      setRoute({ tab })
      return true
    })
    return () => listener.remove()
  }, [tab, canBack])

  const open = (entry: Entry) => setRoute({ tab, detail: { key: entry.key } })
  const ask = (query: string) => {
    const answer = findAnswer(records, query)
    if (answer) setRoute({ tab, detail: { key: answer.key, query } })
    else setRoute({ tab: 'Ask', missing: query })
  }
  const setup = () => setRoute({ tab, configure: true })
  const choose = (mode: Mode) => {
    setRoute({ tab: 'Home' })
    changeScope({ mode, space: scope?.space ?? 'Engineering' }, 'Home')
  }

  let screen: ReactNode
  if (!scope || configure) {
    screen = <Welcome mode={scope?.mode} choose={choose} cancel={scope ? back : undefined} />
  } else if (capture && canCapture(scope)) {
    screen = (
      <Capture
        notes={notes}
        space={scope.space}
        confirm={confirmNote}
        discard={back}
        openInbox={() => setRoute({ tab: 'Inbox' })}
      />
    )
  } else if (item?.service === 'desk') {
    screen = (
      <CitedAnswer matches={matches} entry={item} query={detail?.query || item.data.question} ask={ask} />
    )
  } else if (item?.service === 'agent') {
    screen = <RunDetail entry={item} />
  } else if ((tab === 'Ask' && scope.mode === 'agent') || (tab === 'Agents' && scope.mode === 'desk')) {
    screen = (
      <View style={s.section}>
        <Txt kind="title">{tab}</Txt>
        <Txt color="muted">
          Add {tab === 'Ask' ? brand : 'GrokPtah'} to explore{' '}
          {tab === 'Ask' ? 'saved answers with citations' : 'agent activity'} in {scope.space}.
        </Txt>
        <Action title="Change services" icon={Settings2} onPress={setup} />
      </View>
    )
  } else if (tab === 'Home') {
    screen = (
      <Home
        records={records}
        scope={scope}
        open={open}
        ask={ask}
        spaces={() => setRoute({ tab: 'Spaces' })}
        agents={() => setRoute({ tab: 'Agents' })}
        capture={() => setRoute({ tab: 'Home', capture: true })}
      />
    )
  } else if (tab === 'Ask') {
    screen = (
      <Suggestions
        matches={matches}
        answers={records.filter((e) => e.service === 'desk')}
        ask={ask}
        query={missing ?? ''}
      />
    )
  } else if (tab === 'Agents') {
    screen = <AgentList records={records} open={open} />
  } else if (tab === 'Inbox') {
    screen = <InboxScreen notes={notes} records={records} open={open} scope={scope} />
  } else {
    screen = (
      <Spaces
        records={records}
        scope={scope}
        configure={setup}
        select={(next) => changeScope(next, 'Spaces')}
      />
    )
  }

  const agentOnly = scope?.mode === 'agent' && !configure
  const darkMode = c === dark
  return (
    <>
      <View style={[s.spread, layout.header, { borderColor: c.line }]}>
        <View style={[s.row, s.shrink, { gap: 8 }]}>
          {canBack ? (
            <Tap label="Back" onPress={back} style={[s.tap, { width: 44 }]}>
              <ArrowLeft size={21} color={c.text} />
            </Tap>
          ) : (
            <Mark agent={agentOnly} />
          )}
          <Txt kind="label">
            {canBack
              ? configure
                ? 'Services'
                : capture
                  ? 'Capture'
                  : activeTab
              : agentOnly
                ? 'GrokPtah'
                : brand}
          </Txt>
        </View>
        <View style={[s.row, { gap: 5 }]}>
          <View style={[s.chip, { backgroundColor: c.soft, alignSelf: 'center' }]}>
            <Txt color="accent" kind="small">
              {narrow ? 'Demo' : 'Offline demo'}
            </Txt>
          </View>
          <Tap
            style={[s.tap, { width: 44 }]}
            label={darkMode ? 'Use light theme' : 'Use dark theme'}
            onPress={toggleTheme}
          >
            {darkMode ? <Sun size={19} color={c.muted} /> : <Moon size={19} color={c.muted} />}
          </Tap>
        </View>
      </View>
      <ScrollView
        key={JSON.stringify(route)}
        keyboardShouldPersistTaps="handled"
        style={s.flex}
        contentContainerStyle={[layout.page, { paddingHorizontal: narrow ? 14 : 21 }]}
      >
        {screen}
      </ScrollView>
      {!showServiceSelection && (
        <View
          accessibilityRole="tablist"
          style={[layout.nav, { backgroundColor: c.sidebar, borderColor: c.line }]}
        >
          {tabs.map(({ title, icon: Icon }) => {
            const selected = activeTab === title
            return (
              <Tap
                key={title}
                label={title}
                tab
                selected={selected}
                style={layout.navItem}
                onPress={() => setRoute({ tab: title })}
              >
                <Icon size={22} strokeWidth={selected ? 2.1 : 1.75} color={selected ? c.accent : c.dim} />
                <Txt
                  kind="small"
                  color={selected ? 'accent' : 'muted'}
                  style={{ fontSize: narrow ? 10 : 11 }}
                >
                  {title}
                </Txt>
                {selected && <View style={[layout.navDot, { backgroundColor: c.accent }]} />}
              </Tap>
            )
          })}
        </View>
      )}
    </>
  )
}

export function App() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold })
  const [c, setPalette] = useState(dark)
  const [session, setSession] = useState<{ scope?: Scope; tab: Tab; notes: readonly SessionNote[] }>({
    tab: 'Home',
    notes: [],
  })
  const { scope, tab } = session
  return (
    <SafeAreaProvider>
      <StatusBar barStyle={c === dark ? 'light-content' : 'dark-content'} />
      <Theme.Provider value={c}>
        <SafeAreaView style={[s.flex, { backgroundColor: c.sidebar }]}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[layout.frame, { backgroundColor: c.bg }]}
          >
            {(loaded || error) &&
              (isHosted ? (
                <Hosted toggleTheme={() => setPalette(c === dark ? light : dark)} />
              ) : (
                <Workspace
                  key={JSON.stringify(scope)}
                  initialTab={tab}
                  scope={scope}
                  changeScope={(next, initialTab) =>
                    setSession((current) => ({ ...current, scope: next, tab: initialTab }))
                  }
                  notes={scope ? visibleNotes(scope, session.notes) : []}
                  confirmNote={(reviewed) =>
                    setSession((current) => {
                      if (!current.scope) return current
                      const notes = saveReviewedNote(current.scope, current.notes, reviewed)
                      return notes === current.notes ? current : { ...current, notes }
                    })
                  }
                  toggleTheme={() => setPalette(c === dark ? light : dark)}
                />
              ))}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Theme.Provider>
    </SafeAreaProvider>
  )
}
