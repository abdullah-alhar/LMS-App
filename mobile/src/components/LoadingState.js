import { ActivityIndicator, Text, View } from 'react-native';
import { useLumenStyles } from '../styles';

export default function LoadingState({ message }) {
  const styles = useLumenStyles();
  return (
    <View accessibilityRole="progressbar" style={styles.page}>
      <ActivityIndicator size="large" />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}
