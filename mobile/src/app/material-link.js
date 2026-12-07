import { useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import ErrorState from '../components/ErrorState';
import { webUrl } from '../features/materials/materialUrls';
import getRouteParam from '../utils/getRouteParam';
import styles from '../styles';

export default function MaterialLinkScreen() {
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
    <View style={{ flex: 1 }}>
      <View style={styles.sectionHeader}>
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => (
          router.canGoBack() ? router.back() : router.replace('/home')
        )}>
          <Text style={styles.textButtonLabel}>‹ Close</Text>
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous page" style={styles.textButton}
            disabled={!history.canGoBack || Boolean(error)} onPress={() => browser.current?.goBack()}>
            <Text style={history.canGoBack && !error ? styles.textButtonLabel : styles.courseDescription}>‹</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Next page" style={styles.textButton}
            disabled={!history.canGoForward || Boolean(error)} onPress={() => browser.current?.goForward()}>
            <Text style={history.canGoForward && !error ? styles.textButtonLabel : styles.courseDescription}>›</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.textButton} disabled={!source}
            onPress={() => error ? retry() : browser.current?.reload()}>
            <Text style={styles.textButtonLabel}>Reload</Text>
          </Pressable>
        </View>
      </View>
      <Text accessibilityRole="header" numberOfLines={1} style={styles.courseTitle}>{title || 'Course link'}</Text>
      {source ? <Text numberOfLines={1} style={styles.courseDescription}>{host || webUrl(url)?.hostname}</Text> : null}
      {!source || error ? (
        <ErrorState message={error || 'This material does not have a valid web address.'} onRetry={source ? retry : undefined} />
      ) : (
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
          onError={() => setError('Could not load this page. Check your connection and try again.')}
          onRenderProcessGone={() => setError('This page stopped responding. Reload to try again.')}
          onContentProcessDidTerminate={() => setError('This page stopped responding. Reload to try again.')}
          javaScriptCanOpenWindowsAutomatically={false}
          allowFileAccess={false}
          sharedCookiesEnabled={false}
          thirdPartyCookiesEnabled={false}
          incognito
        />
      )}
    </View>
  );
}
