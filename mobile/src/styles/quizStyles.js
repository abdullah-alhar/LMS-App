import { StyleSheet } from 'react-native';

export default (colors) => StyleSheet.create({
  quizHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 12,
  },
  quizHeaderText: {
    flex: 1,
  },
  quizStatus: {
    marginTop: 10,
    color: colors.statusText,
    fontWeight: '600',
  },
  quizScore: {
    marginTop: 8,
    fontSize: 36,
    fontFamily: 'LumenDisplay',
    color: colors.text,
    textAlign: 'center',
  },
  correctResult: {
    marginTop: 8,
    color: colors.success,
    fontFamily: 'LumenDisplay',
  },
  incorrectResult: {
    marginTop: 8,
    color: colors.danger,
    fontFamily: 'LumenDisplay',
  },
  quizHint: {
    fontFamily: 'LumenBody',
    marginTop: 12,
    marginBottom: 8,
    color: colors.mutedText,
    lineHeight: 20,
  },
  timerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    padding: 14,
    borderRadius: 24,
    backgroundColor: colors.softSurface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timerTitle: {
    flex: 1,
    marginRight: 12,
    fontSize: 18,
    fontFamily: 'LumenDisplay',
    color: colors.text,
  },
  timerText: {
    fontSize: 22,
    fontFamily: 'LumenMono',
    fontVariant: ['tabular-nums'],
    color: colors.secondaryText,
  },
  timerUrgent: {
    fontSize: 22,
    fontFamily: 'LumenMono',
    fontVariant: ['tabular-nums'],
    color: colors.danger,
  },
  answerOption: {
    marginTop: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#d3dbe7',
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  answerOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryTint,
  },
  answerOptionText: {
    fontFamily: 'LumenBody',
    fontSize: 15,
    color: colors.text,
  },
  optionEditorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  correctOptionButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#aab5c5',
    borderRadius: 22,
  },
  correctOptionSelected: {
    borderColor: colors.success,
    backgroundColor: colors.successSurface,
  },
  correctOptionText: {
    color: colors.secondaryText,
    fontFamily: 'LumenDisplay',
  },
  optionInput: {
    flex: 1,
  },
  marksInput: {
    marginTop: 8,
  },
});
