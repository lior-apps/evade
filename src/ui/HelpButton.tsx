import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { themed, useColors } from '../const/colors';
import { GlassButton } from './GlassButton';

export function HelpButton({
  topic,
  text,
  testID,
}: {
  topic: string;
  text: string;
  testID: string;
}) {
  const styles = useStyles();
  const colors = useColors();
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return (
    <>
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${t('common.help')}: ${topic}`}
        testID={testID}
        onPress={() => setVisible(true)}
      >
        <Ionicons
          name="help-circle-outline"
          size={26}
          color={colors.accent}
          allowFontScaling={false}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </Pressable>
      <HelpSheet topic={topic} text={text} visible={visible} onClose={() => setVisible(false)} />
    </>
  );
}

function HelpSheet({
  topic,
  text,
  visible,
  onClose,
}: {
  topic: string;
  text: string;
  visible: boolean;
  onClose: () => void;
}) {
  const styles = useStyles();
  const { t } = useTranslation();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={Platform.OS === 'android' ? 'slide' : 'fade'}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.sheet}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={2} style={styles.title}>
            {topic}
          </Text>
          <ScrollView style={styles.body}>
            <Text style={styles.text}>{text}</Text>
          </ScrollView>
          <GlassButton title={t('common.done')} onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = themed((colors) => ({
  button: {
    width: 44,
    height: 44,
    minWidth: 44,
    minHeight: 44,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.55 },
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrim,
    justifyContent: Platform.OS === 'android' ? 'flex-end' : 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '100%',
    backgroundColor: colors.backgroundDeep,
    padding: 24,
    gap: 20,
  },
  body: { flexShrink: 1 },
  title: { color: colors.textPrimary, fontFamily: 'HazardDisplay', fontSize: 22 },
  text: { color: colors.textPrimary, fontSize: 16, lineHeight: 24 },
}));
