import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import Svg, { Line, Path, Polyline } from 'react-native-svg';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenBackHeader } from '../components/LumenHeader';
import pdfViewerHtml from '../features/documents/pdfViewerHtml';
import { readPdfForPreview, saveDocument } from '../services/documentService';
import getErrorMessage from '../utils/getErrorMessage';
import getRouteParam from '../utils/getRouteParam';
import { useLumenColors } from '../styles';

const viewerBaseUrl = 'https://pdf-preview.invalid/';
const previewErrors = {
  InvalidPDFException: 'This file is damaged or is not a valid PDF.',
  PasswordException: 'This PDF is password-protected.',
  RendererInitializationError: 'The PDF viewer could not start. Reload the app and try again.',
};

export default function PdfPreviewScreen() {
  const colors = useLumenColors();
  const params = useLocalSearchParams();
  const kind = getRouteParam(params.kind);
  const id = getRouteParam(params.id);
  const courseId = getRouteParam(params.courseId);
  const name = getRouteParam(params.name);
  const [bytes, setBytes] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [downloadMessage, setDownloadMessage] = useState('');

  const download = async () => {
    setSaving(true);
    setDownloadMessage('');
    try {
      await saveDocument({ kind, id, courseId, name: name || 'Document.pdf' });
      setDownloadMessage('Saved to Downloads.');
    } catch (err) {
      setDownloadMessage(getErrorMessage(err, 'Could not save this PDF.'));
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    readPdfForPreview({ kind, id, courseId }, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setBytes(data);
      },
      (err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err, 'Could not load the PDF'));
      },
    );
    return () => controller.abort();
  }, [kind, id, courseId, attempt]);

  const source = useMemo(() => (
    bytes ? { html: pdfViewerHtml(bytes), baseUrl: viewerBaseUrl } : null
  ), [bytes]);
  const retry = () => {
    setError('');
    setBytes('');
    setAttempt((current) => current + 1);
  };
  const showPreviewError = () => setError('This PDF could not be displayed.');
  const handleViewerMessage = ({ nativeEvent }) => {
    try {
      const { type, code } = JSON.parse(nativeEvent.data);
      if (type === 'preview-error') {
        setError(previewErrors[code] ?? 'The viewer could not render this PDF.');
      }
    } catch {
      showPreviewError();
    }
  };

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenBackHeader
          eyebrow="PDF"
          title={name || 'PDF preview'}
          backHref="/home"
          right={
            kind !== 'saved' ? (
              <Pressable
                accessibilityRole="button"
                onPress={download}
                disabled={saving || !source || Boolean(error)}
                style={[local.dlBtn, { backgroundColor: colors.action, opacity: saving || !source || error ? 0.5 : 1 }]}
              >
                <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <Polyline points="7 10 12 15 17 10" />
                  <Line x1={12} x2={12} y1={15} y2={3} />
                </Svg>
                <Text style={[local.dlText, { color: colors.onAction }]}>{saving ? 'Saving…' : 'Download'}</Text>
              </Pressable>
            ) : null
          }
        />

        {downloadMessage ? (
          <View style={[local.banner, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <Text accessibilityLiveRegion="polite" style={[local.bannerText, { color: colors.text }]}>{downloadMessage}</Text>
          </View>
        ) : null}

        {error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : !source ? (
          <ContentSkeleton count={3} />
        ) : (
          <View style={[local.viewerSurface, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <WebView
              source={source}
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={({ url }) => url === viewerBaseUrl || url === 'about:blank'}
              onMessage={handleViewerMessage}
              onError={showPreviewError}
              onContentProcessDidTerminate={showPreviewError}
              onRenderProcessGone={showPreviewError}
              javaScriptCanOpenWindowsAutomatically={false}
              setSupportMultipleWindows={false}
              allowFileAccess={false}
              incognito
              style={local.webview}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, gap: 12 },
  dlBtn: { minHeight: 44, paddingHorizontal: 14, borderRadius: 9999, flexDirection: 'row', alignItems: 'center', gap: 6 },
  dlText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  banner: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  bannerText: { fontFamily: 'LumenBody', fontSize: 13 },
  viewerSurface: { flex: 1, borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: 'transparent' },
});
