import { useState } from 'react'
import { Keyboard, TextInput, View, useWindowDimensions } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { ArrowRight, Camera, Check, CircleCheck, Inbox, Link, LockKeyhole, Mic, NotebookPen } from './icons'
import type { Space } from './catalog'
import { noteLimit, type NoteSource, type SessionNote } from './notes'
import { Action, fonts, Row, s, Sheet, Tap, Txt, useTheme } from './ui'

const formats = { Text: NotebookPen, Voice: Mic, Photo: Camera, Link }
const samples = {
  Personal: {
    Text: '',
    Voice: 'Download the return ticket on Thursday evening.',
    Photo: 'Packing list · Jacket, charger, water bottle.',
    Link: 'https://example.org/travel/weekend',
  },
  Engineering: {
    Text: '',
    Voice: 'Follow up with Payments after the next test run.',
    Photo: 'Whiteboard · Verify the pool limit of 40 before changing timeouts.',
    Link: 'https://example.org/engineering/onboarding',
  },
}
const descriptions = {
  Text: 'Write a short note. Links stay plain text.',
  Voice: 'Sample transcript · No microphone access',
  Photo: 'Sample image text · No camera access',
  Link: 'Sample URL · This link stays plain text',
}

function Destination({ space }: { space: Space }) {
  const c = useTheme()
  return (
    <View style={[s.tile, { backgroundColor: c.soft, borderColor: c.border }]}>
      <View style={s.row}>
        <LockKeyhole size={17} color={c.green} />
        <Txt kind="label">{space} · Only you</Txt>
      </View>
      <Txt kind="meta" color="muted">
        This device · Session only. Reloading clears your notes. No sync or agent access.
      </Txt>
    </View>
  )
}

function NoteText({ note }: { note: SessionNote }) {
  return (
    <>
      <Txt kind="meta" color="accent">
        {note.source === 'Text' ? 'Typed note' : note.source + ' sample · Text only'}
      </Txt>
      <Txt>{note.text}</Txt>
      <Destination space={note.space} />
    </>
  )
}

export function NoteList({ notes }: { notes: readonly SessionNote[] }) {
  const [selected, select] = useState<number>()
  const note = notes.find((row) => row.id === selected)
  if (!notes.length) return null
  return (
    <View style={s.stack}>
      <Txt kind="heading">Session notes</Txt>
      {notes.map((row) => {
        const title = row.text.replace(/\s+/g, ' ')
        return (
          <Row
            key={row.id}
            icon={formats[row.source]}
            color="green"
            onPress={() => select(row.id)}
            title={title.length > 62 ? title.slice(0, 60) + '…' : title}
            subtitle={row.space + ' · Private · This session'}
          />
        )
      })}
      {note && (
        <Sheet title="Private note" close={() => select(undefined)}>
          <NoteText note={note} />
        </Sheet>
      )}
    </View>
  )
}

function SampleWave() {
  const c = useTheme()
  return (
    <Svg width="100%" height={55} viewBox="0 0 292 80" accessible={false}>
      {Array.from({ length: 58 }, (_, i) => {
        const a = 5 + Math.abs(26 * Math.sin(i / 4) * Math.cos(i / 7)) + 7 * Math.sin(i * 2.91) ** 2
        return (
          <Path
            key={i}
            d={'M' + (i * 5 + 3) + ' ' + (40 - a) + 'v' + a * 2}
            stroke={i < 40 ? c.accent : c.blue}
            strokeWidth={3}
            strokeLinecap="round"
          />
        )
      })}
    </Svg>
  )
}

export function Capture({
  space,
  notes,
  confirm,
  discard,
  openInbox,
}: {
  space: Space
  notes: readonly SessionNote[]
  confirm: (note: SessionNote) => void
  discard: () => void
  openInbox: () => void
}) {
  const c = useTheme()
  const { fontScale } = useWindowDimensions()
  const [id] = useState(notes.length + 1)
  const [source, setSource] = useState<NoteSource>('Text')
  const [drafts, setDrafts] = useState(samples[space])
  const [review, setReview] = useState<SessionNote>()
  const text = drafts[source]
  const saved = notes.find((note) => note.id === id)
  if (saved)
    return (
      <View style={s.section}>
        <CircleCheck color={c.green} size={38} />
        <View accessibilityLiveRegion="polite">
          <Txt kind="title">Note saved for this session</Txt>
        </View>
        <NoteText note={saved} />
        <Action title="View in Inbox" icon={Inbox} onPress={openInbox} />
      </View>
    )

  return (
    <>
      <Txt kind="meta" color="accent">
        {space} · Private
      </Txt>
      <Txt kind="title">Capture a note</Txt>
      <View style={s.section}>
        <View style={[s.row, s.wrap, { gap: 5 }]}>
          {(Object.keys(formats) as NoteSource[]).map((key) => {
            const Icon = formats[key]
            const selected = source === key
            return (
              <Tap
                key={key}
                selected={selected}
                label={key}
                onPress={() => setSource(key)}
                style={[
                  s.tap,
                  s.flex,
                  {
                    minWidth: fontScale > 1.25 ? '45%' : '21%',
                    paddingVertical: 10,
                    gap: 5,
                    backgroundColor: selected ? c.soft : c.panel,
                    borderColor: selected ? c.accent : c.line,
                    borderWidth: 1,
                    borderRadius: 13,
                  },
                ]}
              >
                <Icon color={selected ? c.accent : c.muted} size={19} />
                <Txt kind="meta" color={selected ? 'accent' : 'muted'}>
                  {key}
                </Txt>
              </Tap>
            )
          })}
        </View>
        {source === 'Voice' && <SampleWave />}
        <Txt kind="meta" color="muted">
          {descriptions[source]}
        </Txt>
        <TextInput
          key={source}
          accessibilityLabel="Note text"
          value={text}
          onChangeText={(value) => setDrafts((current) => ({ ...current, [source]: value }))}
          multiline
          textAlignVertical="top"
          autoComplete="off"
          autoCorrect={false}
          spellCheck={false}
          maxLength={noteLimit}
          placeholder="What would you like to remember?"
          placeholderTextColor={c.dim}
          style={[
            s.field,
            {
              fontFamily: fonts.regular,
              fontSize: 16,
              lineHeight: 24,
              color: c.text,
              backgroundColor: c.panel,
              borderColor: c.border,
              minHeight: 136,
              paddingTop: 14,
              paddingBottom: 14,
            },
          ]}
        />
        <View style={s.spread}>
          <Txt kind="small" color="muted">
            Only reviewed text is kept.
          </Txt>
          <Txt kind="mono" color="dim">
            {text.length}/{noteLimit}
          </Txt>
        </View>
        <Destination space={space} />
        <Action
          title="Review draft"
          icon={ArrowRight}
          disabled={!text.trim()}
          onPress={() => {
            Keyboard.dismiss()
            setReview({ id, space, source, text: text.trim() })
          }}
        />
        <Action quiet title="Discard draft" onPress={discard} />
      </View>
      {review && (
        <Sheet title="Review note" close={() => setReview(undefined)}>
          <NoteText note={review} />
          <Action
            title="Confirm save"
            icon={Check}
            onPress={() => {
              confirm(review)
              setDrafts(samples[space])
              setReview(undefined)
            }}
          />
          <Action quiet title="Edit note" icon={NotebookPen} onPress={() => setReview(undefined)} />
          <Tap style={s.tap} onPress={discard}>
            <Txt kind="meta" color="muted">
              Discard draft
            </Txt>
          </Tap>
        </Sheet>
      )}
    </>
  )
}
