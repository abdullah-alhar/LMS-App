import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, router, useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import AppButton from '../components/AppButton';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import KeyboardForm from '../components/KeyboardForm';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenBackHeader } from '../components/LumenHeader';
import { enrolInCourse, getCourse } from '../services/courseService';
import { courseCoverSource } from '../styles/lumenArtwork';
import { useLumenColors, useLumenStyles } from '../styles';
import getErrorMessage from '../utils/getErrorMessage';
import getRouteParam from '../utils/getRouteParam';

export default function EnrollInCourseScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const courseId = getRouteParam(useLocalSearchParams().courseId);
  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [enrolled, setEnrolled] = useState(false);

  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (!courseId) {
        if (active) setError('Course not specified.');
        return;
      }
      getCourse(courseId)
        .then(({ data }) => { if (active) setCourse(data); })
        .catch((err) => { if (active) setError(getErrorMessage(err, 'Could not load this course.')); });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [courseId, reload]);

  const submit = async () => {
    if (!key.trim()) {
      setMessage('Please enter an enrollment code.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await enrolInCourse(courseId, key.trim());
      setEnrolled(true);
    } catch (err) {
      if (err.response?.status === 409) setEnrolled(true);
      else setMessage(getErrorMessage(err, 'Incorrect enrollment code. Check the code and try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <KeyboardForm contentContainerStyle={local.scrollContent}>
        <LumenBackHeader title="Enroll in course" backHref="/browse-courses" backLabel="Back to courses" largeTitle />

        {error ? (
          <ErrorState message={error} onRetry={() => {
            setError('');
            setReload((n) => n + 1);
          }}>
            <Link href="/browse-courses" dismissTo style={styles.textButtonLabel}>Back to courses</Link>
          </ErrorState>
        ) : !course ? (
          <ContentSkeleton variant="detail" count={2} />
        ) : (
          <View style={local.body}>
            <View style={[local.courseCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
              <View style={local.thumbWrap}>
                <Image source={courseCoverSource(course, 2)} style={local.thumbImg} resizeMode="cover" />
              </View>
              <View style={local.cardRow}>
                <View style={local.cardTextCol}>
                  <Text style={[local.monoCode, { color: colors.primary }]}>{course.code}</Text>
                  <Text style={[local.cardTitle, { color: colors.text }]}>{course.title}</Text>
                  <Text style={[local.bodySm, { color: colors.mutedText }]}>
                    {course.lecturer?.name || 'Lecturer'}
                  </Text>
                </View>
                <View style={[local.badge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[local.badgeText, { color: enrolled ? colors.primary : colors.mutedText }]}>
                    {enrolled ? 'REGISTERED' : 'AVAILABLE'}
                  </Text>
                </View>
              </View>
              {course.description ? (
                <View style={[local.descFooter, { borderTopColor: colors.divider }]}>
                  <Text style={[local.bodySm, { color: colors.mutedText }]}>{course.description}</Text>
                </View>
              ) : null}
            </View>

            {enrolled ? (
              <View style={[local.successCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <View style={local.successTop}>
                  <View style={[local.checkCircle, { backgroundColor: colors.action }]}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="M20 6 9 17l-5-5" />
                    </Svg>
                  </View>
                  <View style={local.cardTextCol}>
                    <Text style={[local.cardTitle, { color: colors.text }]}>Enrolled in {course.title}</Text>
                    <Text style={[local.bodySm, { color: colors.mutedText }]}>
                      {course.code} is now Registered and added to My courses.
                    </Text>
                  </View>
                </View>
                <AppButton onPress={() => router.replace(`/course/${courseId}`)}>
                  <Text style={styles.buttonText}>Open Course detail ›</Text>
                </AppButton>
                <Link href="/browse-courses" dismissTo asChild>
                  <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.cancelPill, { backgroundColor: colors.surface, borderColor: colors.border }])}>
                    <Text style={[local.cancelText, { color: colors.text }]}>Back to Browse</Text>
                  </Pressable>
                </Link>
              </View>
            ) : (
              <>
                <View style={[local.inputCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                  <Text style={[local.monoLabel, { color: colors.mutedText }]}>ENROLLMENT CODE</Text>
                  <View
                    style={[
                      local.inputShell,
                      {
                        backgroundColor: colors.surface,
                        borderColor: message ? colors.dangerBorder : colors.border,
                      },
                    ]}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                      <Path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4" />
                      <Path d="m21 2-9.6 9.6" />
                      <Circle cx={7.5} cy={15.5} r={5.5} />
                    </Svg>
                    <TextInput
                      accessibilityLabel="Enrollment code"
                      placeholder="Enter enrollment code"
                      placeholderTextColor={colors.mutedText}
                      value={key}
                      onChangeText={(value) => { setKey(value); if (message) setMessage(''); }}
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={[local.codeInput, { color: colors.text }]}
                    />
                  </View>
                  <Text style={[local.bodySm, { color: colors.mutedText }]}>
                    Ask your lecturer for the course code.
                  </Text>
                  {message ? (
                    <View accessibilityRole="alert" style={[local.errBox, { backgroundColor: colors.surface, borderColor: colors.dangerBorder }]}>
                      <Text style={[local.bodySm, { color: colors.danger }]}>{message}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={local.dock}>
                  <AppButton onPress={submit} loading={busy} disabled={!key.trim()}>
                    <Text style={styles.buttonText}>Enroll</Text>
                  </AppButton>
                  <Link href="/browse-courses" dismissTo asChild>
                    <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.cancelPill, { backgroundColor: colors.glass, borderColor: colors.glassBorder }])}>
                      <Text style={[local.cancelText, { color: colors.text }]}>Cancel</Text>
                    </Pressable>
                  </Link>
                </View>
              </>
            )}
          </View>
        )}
      </KeyboardForm>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32, gap: 16 },
  body: { flex: 1, justifyContent: 'space-between', gap: 16 },
  courseCard: { borderRadius: 24, borderWidth: 1, padding: 12, gap: 12 },
  thumbWrap: { width: '100%', height: 140, borderRadius: 16, overflow: 'hidden', backgroundColor: '#031427' },
  thumbImg: { width: '100%', height: '100%' },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 4 },
  cardTextCol: { flex: 1, minWidth: 0, gap: 2 },
  monoCode: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13, lineHeight: 18 },
  badge: { borderRadius: 9999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 4 },
  badgeText: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  descFooter: { borderTopWidth: 1, paddingTop: 10, paddingHorizontal: 4, paddingBottom: 4 },
  inputCard: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 10 },
  monoLabel: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 48,
    gap: 10,
  },
  codeInput: { flex: 1, fontFamily: 'LumenMono', fontSize: 14, minHeight: 46 },
  errBox: { borderRadius: 16, borderWidth: 1, padding: 12 },
  successCard: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 14 },
  successTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  checkCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  dock: { gap: 8, marginTop: 'auto' },
  cancelPill: { minHeight: 44, borderRadius: 9999, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontFamily: 'LumenBody', fontSize: 14, fontWeight: '600' },
});
