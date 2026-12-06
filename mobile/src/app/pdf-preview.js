import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import pdfViewerHtml from '../features/documents/pdfViewerHtml';
import { readPdfForPreview } from '../services/documentService';
import getErrorMessage from '../utils/getErrorMessage';
import getRouteParam from '../utils/getRouteParam';
import styles from '../styles';

const viewerBaseUrl = 'https://pdf-preview.invalid/';
const previewErrors = {
  InvalidPDFException: 'This file is damaged or is not a valid PDF.',
  PasswordException: 'This PDF is password-protected.',
  RendererInitializationError: 'The PDF viewer could not start. Reload the app and try again.',
};

export default function PdfPreviewScreen() {
  const params = useLocalSearchParams();
  const kind = getRouteParam(params.kind);
  const id = getRouteParam(params.id);
  const courseId = getRouteParam(params.courseId);
  const name = getRouteParam(params.name);
  const [bytes, setBytes] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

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
    <View style={{ flex: 1 }}>
      <View style={styles.sectionHeader}>
        <Pressable
          accessibilityRole="button"
          style={styles.textButton}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/home')}
        >
          <Text style={styles.textButtonLabel}>‹ Back</Text>
        </Pressable>
        <Text accessibilityRole="header" style={[styles.courseTitle, { flex: 1 }]} numberOfLines={1}>
          {name || 'PDF preview'}
        </Text>
      </View>
      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !source ? (
        <LoadingState message="Loading PDF…" />
      ) : (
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
        />
      )}
    </View>
  );
}
