import { StyleSheet, Text, TextInput, Pressable, View } from 'react-native';
import type { ComponentProps } from 'react';
export function Input({
  label,
  ...props
}: ComponentProps<typeof TextInput> & { label: string }) {
  return (
    <View style={{ marginVertical: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={s.input} {...props} />
    </View>
  );
}
export function Button({
  title,
  primary = false,
  disabled = false,
  onPress,
}: {
  title: string;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[s.button, primary && s.primary, disabled && { opacity: 0.4 }]}
    >
      <Text style={[s.buttonText, primary && { color: '#fff' }]}>{title}</Text>
    </Pressable>
  );
}
export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f6f4ed' },
  login: {
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    padding: 16,
    flexGrow: 1,
    justifyContent: 'center',
  },
  loginCard: {
    backgroundColor: '#fffefa',
    borderWidth: 1,
    borderColor: '#ddd9cd',
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  loginTitle: {
    fontFamily: 'serif',
    fontSize: 24,
    color: '#27261e',
    marginTop: 4,
    textAlign: 'center',
  },
  loginIntro: {
    color: '#625f55',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  pinDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 4,
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#7b7564',
  },
  pinDotActive: { backgroundColor: '#28583f', borderColor: '#28583f' },
  pinPad: {
    alignSelf: 'center',
    width: 228,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  pinKey: {
    width: 72,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#f1f1eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinKeyPressed: { backgroundColor: '#dde9de' },
  pinKeyDisabled: { opacity: 0.45 },
  pinKeySpacer: { width: 72, height: 44 },
  pinKeyText: { color: '#27261e', fontSize: 20, fontWeight: '600' },
  brand: {
    fontFamily: 'serif',
    fontSize: 23,
    color: '#443d2c',
    textAlign: 'center',
  },
  title: {
    fontFamily: 'serif',
    fontSize: 42,
    color: '#27261e',
    marginTop: 18,
    marginBottom: 18,
  },
  subtitle: {
    fontFamily: 'serif',
    fontSize: 27,
    color: '#27261e',
    marginBottom: 14,
  },
  muted: { color: '#7b7564', fontSize: 14, lineHeight: 23 },
  small: { color: '#7b7564', fontSize: 11 },
  bold: { fontWeight: '600', color: '#27261e', fontSize: 15 },
  kicker: { fontSize: 10, letterSpacing: 1, color: '#9d3f25' },
  topbar: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd9cd',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd9cd',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  column: { flexDirection: 'column' },
  pos: { flex: 1, flexDirection: 'row' },
  catalog: { flex: 1 },
  cart: {
    width: 355,
    borderLeftWidth: 1,
    borderLeftColor: '#ddd9cd',
    backgroundColor: '#fffefa',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  product: {
    backgroundColor: '#ede7d8',
    borderWidth: 1,
    borderColor: '#e1d8c4',
    borderRadius: 5,
    padding: 20,
    minWidth: 170,
    flexGrow: 1,
    maxWidth: 300,
    minHeight: 145,
  },
  productImage: {
    width: '100%',
    height: 110,
    borderRadius: 4,
    marginBottom: 12,
    backgroundColor: '#ddd6c6',
  },
  productName: {
    fontFamily: 'serif',
    fontSize: 26,
    marginVertical: 17,
    color: '#302c22',
  },
  cartLine: {
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd9cd',
    gap: 9,
  },
  button: {
    backgroundColor: '#fffefa',
    borderWidth: 1,
    borderColor: '#d9d2bf',
    borderRadius: 5,
    paddingHorizontal: 15,
    paddingVertical: 12,
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primary: { backgroundColor: '#9d3f25', borderColor: '#9d3f25' },
  buttonText: { fontSize: 13, fontWeight: '600', color: '#373125' },
  input: {
    borderWidth: 1,
    borderColor: '#d9d2bf',
    backgroundColor: '#fffefa',
    padding: 13,
    borderRadius: 4,
    fontSize: 16,
    minHeight: 48,
    color: '#27261e',
  },
  label: { fontSize: 12, color: '#766e5c', marginBottom: 7 },
  error: {
    color: '#8e3922',
    backgroundColor: '#f4e0d5',
    padding: 14,
    margin: 12,
    borderRadius: 4,
  },
  warning: { color: '#9d3f25', fontSize: 12, marginTop: 16 },
  success: {
    backgroundColor: '#e3e9d9',
    padding: 16,
    margin: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  overlay: {
    flex: 1,
    backgroundColor: '#221c1688',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    padding: 24,
    backgroundColor: '#f6f4ed',
    borderRadius: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 16,
  },
  order: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd9cd',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    flexWrap: 'wrap',
  },
  printerCard: {
    backgroundColor: '#fffefa',
    borderWidth: 1,
    borderColor: '#ddd9cd',
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#edeae2',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: '#28583f' },
  printerChoice: {
    borderWidth: 1,
    borderColor: '#d9d2bf',
    borderRadius: 12,
    padding: 14,
    gap: 4,
  },
  printerChoiceActive: {
    borderColor: '#28583f',
    backgroundColor: '#edf3ed',
  },
  noteBox: {
    backgroundColor: '#edf3ed',
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
});
