import { StyleSheet } from 'react-native';
export const menuLayout = StyleSheet.create({
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  backButton: {
    minWidth: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
