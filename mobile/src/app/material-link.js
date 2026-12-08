import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenBackHeader } from '../components/LumenHeader';
import { webUrl } from '../features/materials/materialUrls';
import getRouteParam from '../utils/getRouteParam';
import { useLumenColors } from '../styles';

export default function MaterialLinkScreen() {
  const colors = useLumenColors();
  const params = useLocalSearchParams();
  const url = getRouteParam(params.url);
  const title = getRouteParam(params.title);
  const source = useMemo(() => {
    const initial = webUrl(url);
    return initial && { uri: initial.href };
  }, [url]);
  const browser = useRef(null);
  const [history, setHistory] = useState({ canGoBack: false, canGoForward: false });
  const [host, setHost] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    setError('');
    setHistory({ canGoBack: false, canGoForward: false });
    setHost('');
    setAttempt((current) => current + 1);
  };

  const openInBrowser = ({ nativeEvent }) => {
    const destination = webUrl(nativeEvent.targetUrl);
    if (destination) {
      browser.current?.injectJavaScript(`window.location.assign(${JSON.stringify(destination.href)}); true;`);
    }
  };

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenBackHeader
          eyebrow={source ? host || webUrl(url)?.hostname : 'External resource'}
          title={title || 'Course link'}
          backHref="/home"
          right={
            <View style={local.navRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous page"
                disabled={!history.canGoBack || Boolean(error)}
                onPress={() => browser.current?.goBack()}
                style={[local.iconBtn, { backgroundColor: colors.glass, borderColor: colors.glassBorder, opacity: !history.canGoBack || error ? 0.45 : 1 }]}
              >
                <Text style={[local.iconTxt, { color: colors.text }]}>‹</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next page"
                disabled={!history.canGoForward || Boolean(error)}
                onPress={() => browser.current?.goForward()}
                style={[local.iconBtn, { backgroundColor: colors.glass, borderColor: colors.glassBorder, opacity: !history.canGoForward || error ? 0.45 : 1 }]}
              >
                <Text style={[local.iconTxt, { color: colors.text }]}>›</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={!source}
                onPress={() => (error ? retry() : browser.current?.reload())}
                style={[local.reloadBtn, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}
              >
                <Text style={[local.reloadTxt, { color: colors.primary }]}>Reload</Text>
              </Pressable>
            </View>
          }
        />

        {!source || error ? (
          <ErrorState message={error || 'This material does not have a valid web address.'} onRetry={source ? retry : undefined} />
        ) : (
          <View style={[local.webSurface, { borderColor: colors.glassBorder }]}>
            <WebView
              key={attempt}
              ref={browser}
              source={source}
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={({ url: destination }) => Boolean(webUrl(destination))}
              onOpenWindow={openInBrowser}
              onNavigationStateChange={(state) => {
                setHost(webUrl(state.url)?.hostname || '');
                setHistory({ canGoBack: state.canGoBack, canGoForward: state.canGoForward });
              }}
              startInLoadingState
              onHttpError={() => setError('The website could not open this page. Please try again.')}
              onError={() => setError('Could not load this page. Check your connection and try again.')}
              onRenderProcessGone={() => setError('This page stopped responding. Reload to try again.')}
              onContentProcessDidTerminate={() => setError('This page stopped responding. Reload to try again.')}
              javaScriptCanOpenWindowsAutomatically={false}
              allowFileAccess={false}
              sharedCookiesEnabled={false}
              thirdPartyCookiesEnabled={false}
              incognito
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
  navRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  iconTxt: { fontFamily: 'LumenDisplay', fontSize: 18 },
  reloadBtn: { minHeight: 38, paddingHorizontal: 10, borderRadius: 19, borderWidth: 1, justifyContent: 'center' },
  reloadTxt: { fontFamily: 'LumenBody', fontSize: 12, fontWeight: '700' },
  webSurface: { flex: 1, borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
});
