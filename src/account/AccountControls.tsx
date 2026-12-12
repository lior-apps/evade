import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';
import { getRemoteFlags } from '../config/flags';
import { useColors } from '../const/colors';
import { HelpButton } from '../ui/HelpButton';
import { Row } from '../ui/SettingsRow';
import { isExpoGo, isWeb } from '../utils/environment';
import { deleteAccount, retrySync, signIn, signOutAccount, useAccount } from './account';

export function AccountControls() {
  const colors = useColors();

  const account = useAccount();
  if (
    isWeb ||
    isExpoGo ||
    (!account.uid && (Platform.OS === 'ios' || !getRemoteFlags().ff_accounts))
  )
    return null;
  const deleteRow = account.uid && (
    <Row
      icon="delete"
      title="Delete account"
      danger
      disabled={account.busy}
      testID="settings.account.delete"
      onPress={confirmDelete}
    />
  );
  const error = account.error && <AccountError message={account.error} />;
  if (Platform.OS === 'ios') {
    return (
      <>
        {error}
        {deleteRow}
      </>
    );
  }
  return (
    <View testID="settings.account">
      <Row icon="account" title="Account" value={account.uid ? 'Signed in' : undefined}>
        <HelpButton
          topic="Account"
          testID="settings.help.account"
          text="Sign in with Google to sync your progress across devices. Your diamonds, cosmetics, scores and settings sync. Deleting your account keeps data on this device."
        />
      </Row>
      {!account.uid && (
        <Row
          icon="account"
          title="Sign in with Google"
          testID="settings.account.google"
          disabled={account.busy}
          onPress={() => void signIn('google')}
        />
      )}
      {(account.status === 'SigningIn' || account.status === 'Deleting') && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 12,
            minHeight: 60,
            gap: 12,
          }}
        >
          <ActivityIndicator style={{ width: 30 }} size="small" color={colors.accent} />
          <Text style={{ color: colors.textMuted, flex: 1 }}>
            {account.status === 'Deleting' ? 'Deleting account...' : 'Signing in...'}
          </Text>
        </View>
      )}
      {error}
      {account.error && account.uid && (
        <Row icon="account" title="Retry sync" onPress={retrySync} />
      )}
      {account.uid && <SignedInControls providers={account.providers} busy={account.busy} />}
      {deleteRow}
    </View>
  );
}
function SignedInControls({ providers, busy }: { providers: string[]; busy: boolean }) {
  return (
    <>
      {!providers.includes('google.com') && (
        <Row
          icon="account"
          title="Add Google sign-in"
          disabled={busy}
          testID="settings.account.link-google"
          onPress={() => void signIn('google', true)}
        />
      )}
      <Row
        icon="account"
        title="Sign out"
        disabled={busy}
        testID="settings.account.sign-out"
        onPress={() => void signOutAccount()}
      />
    </>
  );
}

const confirmDelete = () =>
  Alert.alert('Delete account', 'Remove your account and synced data. Data on this device stays.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete account', style: 'destructive', onPress: () => void deleteAccount() },
  ]);

function AccountError({ message }: { message: string }) {
  const colors = useColors();
  return (
    <Text
      style={{ color: colors.danger, fontSize: 14, padding: 16 }}
      testID="settings.account.error"
    >
      {message}
    </Text>
  );
}
