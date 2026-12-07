import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import AppButton from '../../components/AppButton';

export default function VideoSettings({ visible, onClose, rate, rates, onRate, muted, onMute }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sheet.backdrop}>
        <View style={sheet.panel} accessibilityViewIsModal>
          <View style={sheet.handle} />

          <View style={sheet.header}>
            <View>
              <Text style={sheet.eyebrow}>PLAYBACK</Text>
              <Text accessibilityRole="header" style={sheet.title}>Video settings</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss settings"
              onPress={onClose}
              style={sheet.closeBtn}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#F8F9FF" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M18 6 6 18" />
                <Path d="m6 6 12 12" />
              </Svg>
            </Pressable>
          </View>

          <View style={sheet.group}>
            <Text style={sheet.groupLabel}>SPEED</Text>
            <View style={sheet.rates}>
              {rates.map((speed) => {
                const selected = rate === speed;
                return (
                  <Pressable
                    key={speed}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    style={[sheet.option, selected && sheet.optionSelected]}
                    onPress={() => onRate(speed)}
                  >
                    <Text style={[sheet.optionText, selected && sheet.optionTextSelected]}>{speed}×</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={sheet.group}>
            <Text style={sheet.groupLabel}>AUDIO</Text>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: muted }}
              style={[sheet.audioRow, muted && sheet.audioRowMuted]}
              onPress={onMute}
            >
              <Text style={sheet.audioText}>{muted ? 'Sound muted' : 'Sound on'}</Text>
              <Text style={sheet.audioBadge}>{muted ? 'MUTED' : 'ON'}</Text>
            </Pressable>
          </View>

          <AppButton onPress={onClose} style={sheet.doneBtn}>
            <Text style={sheet.doneText}>Done</Text>
          </AppButton>
        </View>
      </View>
    </Modal>
  );
}

const sheet = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(3,20,39,0.65)' },
  panel: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: 'rgba(11, 28, 48, 0.96)',
    borderTopWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.24)',
    gap: 16,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(248, 249, 255, 0.25)',
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6, color: '#93CCFF' },
  title: { fontFamily: 'LumenDisplay', fontSize: 22, lineHeight: 26, color: '#F8F9FF' },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#031427',
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: { gap: 8 },
  groupLabel: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6, color: '#9CACC5' },
  rates: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    minWidth: '30%',
    flexGrow: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.22)',
    backgroundColor: 'rgba(3, 20, 39, 0.85)',
    borderRadius: 16,
  },
  optionSelected: {
    backgroundColor: '#54B3F8',
    borderColor: '#54B3F8',
  },
  optionText: { fontFamily: 'LumenMono', fontSize: 13, color: '#F8F9FF' },
  optionTextSelected: { color: '#001D31', fontWeight: '700' },
  audioRow: {
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(147, 204, 255, 0.22)',
    backgroundColor: 'rgba(3, 20, 39, 0.85)',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  audioRowMuted: { borderColor: '#54B3F8' },
  audioText: { fontFamily: 'LumenBody', fontSize: 14, color: '#F8F9FF', fontWeight: '600' },
  audioBadge: { fontFamily: 'LumenMono', fontSize: 11, color: '#93CCFF' },
  doneBtn: { marginTop: 4 },
  doneText: { fontFamily: 'LumenDisplay', fontSize: 16, color: '#001D31', fontWeight: '700' },
});
