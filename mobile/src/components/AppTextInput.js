import { TextInput } from 'react-native';
import { useLumenColors, useLumenStyles } from '../styles';

export default function AppTextInput({ accessibilityLabel, style, ...props }) {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  return (
    <TextInput
      placeholderTextColor={colors.subtleText}
      {...props}
      accessibilityLabel={accessibilityLabel || props.placeholder}
      style={[styles.input, style]}
    />
  );
}
