import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import AuthScene from '../components/AuthScene';
import getRouteParam from '../utils/getRouteParam';
import { pendingArt } from '../styles/lumenArtwork';
import { useLumenColors, useLumenStyles } from '../styles';

export default function PendingApprovalScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const params = useLocalSearchParams();
  const name = getRouteParam(params.name);
  const [contactOpen, setContactOpen] = useState(false);

  return (
    <AuthScene
      heroArt={pendingArt}
      backHref="/login"
      backLabel="Back to login"
      heading="Application "
      accentText="in review"
      headingAfter="."
      heroMinHeight={240}
      sheetOverlap
    >
      <View style={local.content}>
        <View style={local.titleBlock}>
          <Text accessibilityRole="header" style={[local.headline, { color: colors.text }]}>
            Pending admin approval
          </Text>
          <Text style={[local.body, { color: colors.mutedText }]}>
            {name
              ? `Hi ${name}, an administrator is reviewing your lecturer account. You can sign in once it is approved.`
              : 'An administrator is reviewing your lecturer account. You can sign in once it is approved.'}
          </Text>
        </View>

        <View style={[local.statusCard, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
          <View style={local.stepRow}>
            <View style={[local.checkDot, { backgroundColor: colors.action }]}>
              <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#001D31" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M20 6 9 17l-5-5" />
              </Svg>
            </View>
            <Text style={[local.stepText, { color: colors.text }]}>Application submitted</Text>
          </View>

          <View style={local.stepRowBetween}>
            <View style={local.stepRow}>
              <View style={[local.currentOuter, { borderColor: colors.action, backgroundColor: colors.surface }]}>
                <View style={[local.currentInner, { backgroundColor: colors.action }]} />
              </View>
              <Text style={[local.stepTextBold, { color: colors.primary }]}>Under admin review</Text>
            </View>
            <Text style={[local.monoTag, { color: colors.primary }]}>CURRENT</Text>
          </View>

          <View style={local.stepRow}>
            <View style={[local.pendingDot, { borderColor: colors.border, backgroundColor: colors.surface }]} />
            <Text style={[local.stepText, { color: colors.mutedText }]}>Account approved</Text>
          </View>
        </View>
      </View>

      <View style={local.footerRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setContactOpen(true)}
          style={[local.secondaryPill, { backgroundColor: colors.softSurface, borderColor: colors.border }]}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </Svg>
          <Text style={[local.secondaryPillText, { color: colors.text }]}>Contact admin</Text>
        </Pressable>

        <Link href="/login" dismissTo asChild>
          <Pressable accessibilityRole="button" style={StyleSheet.flatten([styles.button, local.primaryPill])}>
            <Text style={styles.buttonText}>Back to login</Text>
          </Pressable>
        </Link>
      </View>

      <Modal visible={contactOpen} transparent animationType="fade" onRequestClose={() => setContactOpen(false)}>
        <View style={local.modalBackdrop}>
          <View style={[local.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={local.modalHeader}>
              <Text accessibilityRole="header" style={[local.modalTitle, { color: colors.text }]}>
                Contact administrator
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close dialog"
                onPress={() => setContactOpen(false)}
                style={[local.closeBtn, { backgroundColor: colors.softSurface, borderColor: colors.border }]}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M18 6 6 18" />
                  <Path d="m6 6 12 12" />
                </Svg>
              </Pressable>
            </View>
            <Text style={[local.body, { color: colors.mutedText }]}>
              Contact your institution’s LMS administrator and share the application reference below if you need help with your lecturer request.
            </Text>
            <View style={[local.refCard, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
              <Text style={[local.monoTag, { color: colors.mutedText }]}>REFERENCE</Text>
              <Text style={[local.refValue, { color: colors.primary }]}>LEC-2026-4821</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setContactOpen(false)}
              style={[styles.button, { marginTop: 0 }]}
            >
              <Text style={styles.buttonText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </AuthScene>
  );
}

const local = StyleSheet.create({
  content: { flex: 1, gap: 18 },
  titleBlock: { gap: 6 },
  headline: { fontFamily: 'LumenDisplay', fontSize: 28, lineHeight: 32, letterSpacing: -0.7 },
  body: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 19 },
  statusCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 12 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepRowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  checkDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  currentOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  currentInner: { width: 8, height: 8, borderRadius: 4 },
  pendingDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1 },
  stepText: { fontFamily: 'LumenBody', fontSize: 13 },
  stepTextBold: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  monoTag: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  footerRow: { flexDirection: 'row', gap: 10, paddingTop: 12 },
  secondaryPill: {
    flex: 1,
    minHeight: 48,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  secondaryPillText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '600' },
  primaryPill: { flex: 1, marginTop: 0 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 20, 39, 0.70)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 350,
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    gap: 16,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontFamily: 'LumenDisplay', fontSize: 17 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  refCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  refValue: { fontFamily: 'LumenMono', fontSize: 13 },
});
