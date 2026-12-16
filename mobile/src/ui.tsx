import { createContext, useContext, useId, type ReactNode } from 'react'
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ChevronRight, X, type LucideIcon } from './icons'
import Svg, { Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg'
import Constants from 'expo-constants'

export const brand = Constants.expoConfig?.name ?? 'Companion'

// Semantic colors mirror storybook/src/styles/tokens.css.
export const dark = {
  bg: '#0d1018',
  sidebar: '#10131c',
  panel: '#151924',
  raised: '#1c2130',
  border: '#292f3e',
  line: '#222736',
  text: '#eff2fb',
  muted: '#a5adc1',
  dim: '#8992ab',
  accent: '#b09bff',
  primary: '#7557e8',
  soft: '#987aff1a',
  green: '#54dabb',
  blue: '#72baff',
  amber: '#ffba73',
}
export const light: typeof dark = {
  bg: '#f6f7fc',
  sidebar: '#fbfbff',
  panel: '#ffffff',
  raised: '#f0f2f8',
  border: '#d7dbea',
  line: '#e5e8f1',
  text: '#181932',
  muted: '#515976',
  dim: '#626a85',
  accent: '#6541cd',
  primary: '#6445ce',
  soft: '#835bff16',
  green: '#08795e',
  blue: '#2e65b4',
  amber: '#a45505',
}
export const Theme = createContext(dark)
export const useTheme = () => useContext(Theme)
export const fonts = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', bold: 'Inter_600SemiBold' }

export const s = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  shrink: { flexShrink: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stack: { gap: 12 },
  compact: { gap: 5 },
  section: { gap: 14, marginTop: 23 },
  hero: { minHeight: 124, justifyContent: 'center' },
  orbit: { position: 'absolute', right: -8 },
  tap: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  tile: { gap: 8, paddingVertical: 15, paddingHorizontal: 15, borderRadius: 16, borderWidth: 1 },
  icon: { height: 38, width: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 50, borderRadius: 13, justifyContent: 'center', padding: 11 },
  input: { flex: 1, paddingVertical: 12, minWidth: 0, fontFamily: fonts.regular, fontSize: 16 },
  field: { borderRadius: 17, borderWidth: 1, padding: 8, paddingLeft: 14 },
  chip: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 22, alignSelf: 'flex-start' },
  wrap: { flexWrap: 'wrap' },
  shade: { flex: 1, backgroundColor: '#02030baf', justifyContent: 'flex-end' },
  sheet: {
    borderTopRightRadius: 24,
    borderTopLeftRadius: 24,
    padding: 22,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
})
const type = StyleSheet.create({
  title: { fontSize: 29, lineHeight: 37, letterSpacing: -1.1, fontFamily: fonts.bold },
  heading: { fontSize: 18, lineHeight: 25, letterSpacing: -0.4, fontFamily: fonts.bold },
  body: { fontSize: 15, lineHeight: 23, fontFamily: fonts.regular },
  label: { fontSize: 15, lineHeight: 21, letterSpacing: -0.2, fontFamily: fonts.medium },
  meta: { fontSize: 13, lineHeight: 19, fontFamily: fonts.medium },
  small: { fontSize: 12, lineHeight: 17, fontFamily: fonts.medium },
  mono: { fontSize: 12, lineHeight: 18, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
})
export function Txt({
  children,
  kind = 'body',
  color = 'text',
  style,
}: {
  children: ReactNode
  kind?: keyof typeof type
  color?: keyof typeof dark
  style?: TextStyle
}) {
  const palette = useTheme()
  return (
    <Text
      accessibilityRole={kind === 'title' || kind === 'heading' ? 'header' : undefined}
      style={[s.shrink, type[kind], { color: palette[color] }, style]}
    >
      {children}
    </Text>
  )
}

export function Tap({
  children,
  label,
  onPress,
  style,
  disabled,
  selected,
  tab,
}: {
  children: ReactNode
  label?: string
  onPress: () => void
  style?: ViewStyle | ViewStyle[]
  disabled?: boolean
  selected?: boolean
  tab?: boolean
}) {
  return (
    <Pressable
      accessibilityRole={tab ? 'tab' : 'button'}
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [style, { opacity: disabled ? 0.47 : pressed ? 0.68 : 1 }]}
    >
      {children}
    </Pressable>
  )
}

export function Action({
  title,
  icon: Icon,
  onPress,
  disabled,
  quiet = false,
}: {
  title: string
  icon?: LucideIcon
  onPress: () => void
  disabled?: boolean
  quiet?: boolean
}) {
  const c = useTheme()
  const color = quiet ? c.accent : '#ffffff'
  return (
    <Tap
      disabled={disabled}
      label={title}
      onPress={onPress}
      style={[s.row, s.action, { backgroundColor: quiet ? c.soft : c.primary }]}
    >
      {Icon && <Icon size={19} color={color} />}
      <Txt kind="label" style={{ color }}>
        {title}
      </Txt>
    </Tap>
  )
}

export function Row({
  title,
  subtitle,
  onPress,
  icon: Icon,
  color = 'accent',
  selected,
  trailing,
}: {
  title: string
  subtitle?: string
  onPress: () => void
  icon: LucideIcon
  color?: keyof typeof dark
  selected?: boolean
  trailing?: ReactNode
}) {
  const c = useTheme()
  return (
    <Tap
      selected={selected}
      onPress={onPress}
      style={[
        s.tile,
        s.row,
        { backgroundColor: selected ? c.soft : c.panel, borderColor: selected ? c.accent : c.line },
      ]}
    >
      <View style={[s.icon, { backgroundColor: c[color] + '16' }]}>
        <Icon size={20} color={c[color]} />
      </View>
      <View style={s.flex}>
        <Txt kind="label">{title}</Txt>
        {subtitle && (
          <Txt color="muted" kind="meta">
            {subtitle}
          </Txt>
        )}
      </View>
      {trailing ?? <ChevronRight size={18} color={c.dim} />}
    </Tap>
  )
}

export function Sheet({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const c = useTheme()
  return (
    <Modal transparent visible animationType="none" onRequestClose={close}>
      <View style={s.shade}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
        <SafeAreaView
          accessibilityViewIsModal
          edges={['bottom']}
          style={[s.sheet, { backgroundColor: c.panel }]}
        >
          <View style={[s.spread, { marginBottom: 8 }]}>
            <Txt kind="heading">{title}</Txt>
            <Tap style={[s.tap, { width: 44 }]} label="Close" onPress={close}>
              <X size={20} color={c.muted} />
            </Tap>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[s.stack, { paddingBottom: 18 }]}
          >
            {children}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  )
}

export function Mark({ agent = false }: { agent?: boolean }) {
  const id = 'logo' + useId().replace(/[^a-z0-9]/gi, '')
  return (
    <Svg width={28} height={28} viewBox={agent ? '0 0 40 40' : '0 0 36 36'} accessible={false}>
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="75%" y2="100%">
          <Stop stopColor={agent ? '#b1fff3' : '#d7ccff'} />
          <Stop offset="0.45" stopColor={agent ? '#41ddcd' : '#a482ff'} />
          <Stop offset="1" stopColor={agent ? '#6d77ff' : '#6854fd'} />
        </LinearGradient>
      </Defs>
      {agent ? (
        <>
          <Path
            fill={'url(#' + id + ')'}
            fillRule="evenodd"
            d="M20 1 36 10v18L20 38 4 28V10L20 1Zm0 6-10.8 6v12L20 31.7 30.8 25v-6.2l-6 3.5V26L20 29v-9.6l15.8-9.1-5 11.3v-8.7L20 7Z"
          />
          <Path d="m12 14 8-4.5 7.4 4.2-8 4.5z" fill="#9dfae3" />
          <Path d="m12 16.2 5.6 3.2V28L12 24.4z" fill="#4cc8cc" />
        </>
      ) : (
        <>
          <Path
            fill={'url(#' + id + ')'}
            d="M16.6 1.6a3 3 0 0 1 2.8 0L33 9.2l-7 4-8-4.4-8.7 4.8v9.7l8.7 4.9 8-4.5 7 3.9-13.6 7.1a3 3 0 0 1-2.8 0L3.8 27.6a3 3 0 0 1-1.5-2.7V11.4a3 3 0 0 1 1.5-2.6z"
          />
          <Path fill="#9278ff" d="M12.4 15.6 18 12.5l5.6 3.1v6.1L18 25l-5.6-3.3z" />
          <Path fill="#bdafff" d="M12.4 15.6 18 12.5l5.6 3.1L18 19z" />
          <Path fill="#72d9ff" d="m26.6 16.5 6.4-3.6v6.9l-6.4 3.5z" />
        </>
      )}
    </Svg>
  )
}

export function Orbit({ size }: { size: number }) {
  const id = 'orbit' + useId().replace(/[^a-z0-9]/gi, '')
  const c = useTheme()
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160" accessible={false}>
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="80%" y2="100%">
          <Stop stopColor={c.green} />
          <Stop offset=".4" stopColor={c.blue} />
          <Stop offset=".76" stopColor={c.accent} />
          <Stop offset="1" stopColor={c.primary} />
        </LinearGradient>
      </Defs>
      {Array.from({ length: 56 }, (_, i) => (
        <Ellipse
          key={i}
          cx={80}
          cy={80}
          rx={59}
          ry={24 + 11 * Math.cos((i * Math.PI) / 14)}
          rotation={(i * 180) / 56}
          origin="80, 80"
          stroke={'url(#' + id + ')'}
          fill="none"
          strokeWidth={0.8}
        />
      ))}
    </Svg>
  )
}
