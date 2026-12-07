import { createContext, useContext } from 'react';
import commonStyles from './commonStyles';
import courseStyles from './courseStyles';
import quizStyles from './quizStyles';
import assignmentStyles from './assignmentStyles';
import { colors, darkColors } from './theme';

const makeStyles = (palette) => ({
  ...commonStyles(palette),
  ...courseStyles(palette),
  ...quizStyles(palette),
  ...assignmentStyles,
});
const light = makeStyles(colors);
const dark = makeStyles(darkColors);

export const LumenTheme = createContext({ mode: 'light', toggle: () => {}, reduceMotion: false });
export const useLumenTheme = () => useContext(LumenTheme);
export const useLumenStyles = () => (useLumenTheme().mode === 'dark' ? dark : light);
export const useLumenColors = () => (useLumenTheme().mode === 'dark' ? darkColors : colors);
