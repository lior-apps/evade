import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';
import { getRemoteFlags } from '../config/flags';
import { useColors } from '../const/colors';
import { HelpButton } from '../ui/HelpButton';
import { Row } from '../ui/SettingsRow';
import { isExpoGo, isWeb } from '../utils/environment';
import { deleteAccount, retrySync, signIn, signOutAccount, useAccount } from './account';

type Account = {
  uid: string | null;
  providers: string[];
  status: 'SignedOut' | 'SigningIn' | 'SignedIn' | 'Deleting';
  busy: boolean;
  error: string | null;
};
type Translate = ReturnType<typeof useTranslation>['t'];

export function AccountControls() {
  const { t } = useTranslation();
  const account = useAccount();
  if (
    isWeb ||
    isExpoGo ||
    (!account.uid && (Platform.OS === 'ios' || !getRemoteFlags().ff_accounts))
  )
    return null;
  const deleteRow = account.uid ? <DeleteAccountRow busy={account.busy} /> : null;
  const error = account.error ? <AccountError message={account.error} /> : null;
  if (Platform.OS === 'ios') {
    return (
      <>
        {error}
        {deleteRow}
      </>
    );
  }
  return <AndroidAccount account={account} deleteRow={deleteRow} error={error} t={t} />;
}

function DeleteAccountRow({ busy }: { busy: boolean }) {
  const { t } = useTranslation();
  return (
    <Row
      icon="delete"
      title={t('account.deleteAccount')}
      danger
      disabled={busy}
      testID="settings.account.delete"
      onPress={() => confirmDelete(t)}
    />
  );
}

function AndroidAccount({
  account,
  deleteRow,
  error,
  t,
}: {
  account: Account;
  deleteRow: ReactNode;
  error: ReactNode;
  t: Translate;
}) {
  const colors = useColors();
  return (
    <View testID="settings.account">
      <Row
        icon="account"
        title={t('account.title')}
        value={account.uid ? t('account.signedIn') : undefined}
      >
        <HelpButton
          topic={t('account.helpTopic')}
          testID="settings.help.account"
          text={t('account.help')}
        />
      </Row>
      {!account.uid && (
        <Row
          icon="account"
          title={t('account.signInGoogle')}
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
            {account.status === 'Deleting' ? t('account.deleting') : t('account.signingIn')}
          </Text>
        </View>
      )}
      {error}
      {account.error && account.uid && (
        <Row icon="account" title={t('account.retrySync')} onPress={retrySync} />
      )}
      {account.uid && <SignedInControls providers={account.providers} busy={account.busy} />}
      {deleteRow}
    </View>
  );
}

function SignedInControls({ providers, busy }: { providers: string[]; busy: boolean }) {
  const { t } = useTranslation();
  return (
    <>
      {!providers.includes('google.com') && (
        <Row
          icon="account"
          title={t('account.addGoogle')}
          disabled={busy}
          testID="settings.account.link-google"
          onPress={() => void signIn('google', true)}
        />
      )}
      <Row
        icon="account"
        title={t('account.signOut')}
        disabled={busy}
        testID="settings.account.sign-out"
        onPress={() => void signOutAccount()}
      />
    </>
  );
}

function confirmDelete(t: Translate) {
  Alert.alert(t('account.deleteAccount'), t('account.deleteConfirm'), [
    { text: t('common.cancel'), style: 'cancel' },
    {
      text: t('account.deleteAccount'),
      style: 'destructive',
      onPress: () => void deleteAccount(),
    },
  ]);
}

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
