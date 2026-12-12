import { NativeModules, Platform, Settings } from 'react-native';
import { create } from 'zustand';
import { getRemoteFlags, isUITest } from '../config/flags';
import { iapManager } from '../iap/iapManager';
import { isExpoGo, isWeb } from '../utils/environment';
import { startProgressTracking } from './progress';

export const useAccount = create<{
  uid: string | null;
  providers: string[];
  status: 'SignedOut' | 'SigningIn' | 'SignedIn' | 'Deleting';
  busy: boolean;
  error: string | null;
}>(() => ({ uid: null, providers: [], status: 'SignedOut', busy: false, error: null }));
let sync: { stop: () => Promise<void>; retry: () => void } | undefined;
let sessionQueue = Promise.resolve();
let deleting = false;
function authSDK(): typeof import('@react-native-firebase/auth') {
  return require('@react-native-firebase/auth');
}
function report(error: unknown) {
  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    ['ERR_REQUEST_CANCELED', '1001', 'SIGN_IN_CANCELLED'].includes(String(error.code))
  )
    return;
  const message =
    error instanceof Error && error.message === 'Delete this Apple-linked account on an iPhone.'
      ? error.message
      : 'Account action failed. Check your connection and try again.';
  useAccount.setState({ error: message });
}
export async function initializeAccounts() {
  const stopProgress = await startProgressTracking();
  if (isUITest()) {
    const fixture =
      Platform.OS === 'ios'
        ? Settings.get('account_fixture')
        : NativeModules?.EvadeLaunchFlags?.account_fixture;
    if (fixture === 'signed-in')
      useAccount.setState({ uid: 'ui-test-account', providers: ['apple.com'], status: 'SignedIn' });
    return stopProgress;
  }
  if (isWeb || isExpoGo) return stopProgress;
  const { getAuth, onAuthStateChanged } = authSDK();
  let disposed = false;
  const stopAuth = onAuthStateChanged(getAuth(), (user) => {
    if (deleting) return;
    sessionQueue = sessionQueue.then(() => restoreSession(user, () => !disposed)).catch(report);
  });
  return () => {
    disposed = true;
    stopAuth();
    stopProgress();
    void sync?.stop();
  };
}
async function restoreSession(
  user: import('@react-native-firebase/auth').FirebaseAuthTypes.User | null,
  active: () => boolean,
) {
  if (!active()) return;
  await sync?.stop();
  sync = undefined;
  if (!user) {
    await iapManager.logOut();
    useAccount.setState({ uid: null, providers: [], status: 'SignedOut' });
    return;
  }
  const current = () => active() && authSDK().getAuth().currentUser?.uid === user.uid;
  if (!current()) return;
  useAccount.setState({
    uid: user.uid,
    providers: user.providerData.map((p) => p.providerId),
    status: 'SignedIn',
  });
  if (Platform.OS === 'ios') return;
  await iapManager.logIn(user.uid);
  if (!current()) return;
  const { startSync } = await import('./sync');
  if (current()) sync = startSync(user.uid, (error) => useAccount.setState({ error }));
}
async function googleCredential() {
  const {
    GoogleSignin,
  }: typeof import('@react-native-google-signin/google-signin') = require('@react-native-google-signin/google-signin');
  GoogleSignin.configure({
    iosClientId: '1059851270990-tnhrh1b15rm74qaubkjj9pp71amsm1dm.apps.googleusercontent.com',
    webClientId: '1059851270990-o8cfuk4bn0a4be0urhketu65shjesu5q.apps.googleusercontent.com',
  });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (response.type === 'cancelled') return null;
  if (!response.data.idToken) throw new Error('Missing Google identity token');
  return authSDK().GoogleAuthProvider.credential(response.data.idToken);
}
async function appleCredential() {
  const {
    appleAuth,
  }: typeof import('@invertase/react-native-apple-authentication') = require('@invertase/react-native-apple-authentication');
  const response = await appleAuth.performRequest({
    requestedOperation: appleAuth.Operation.LOGIN,
    requestedScopes: [appleAuth.Scope.EMAIL],
  });
  if (!response.identityToken) throw new Error('Missing Apple identity token');
  return {
    credential: authSDK().AppleAuthProvider.credential(response.identityToken, response.nonce),
    code: response.authorizationCode,
  };
}
async function action(work: () => Promise<void>) {
  if (useAccount.getState().busy) return;
  useAccount.setState({ busy: true, error: null });
  try {
    await work();
    await sessionQueue;
  } catch (error) {
    report(error);
  } finally {
    useAccount.setState({ busy: false });
  }
}
export function signIn(provider: 'apple' | 'google', link = false) {
  return action(async () => {
    if (Platform.OS === 'ios' || !getRemoteFlags().ff_accounts) return;
    const { getAuth, signInWithCredential, linkWithCredential } = authSDK();
    const user = getAuth().currentUser;
    if (!user) useAccount.setState({ status: 'SigningIn' });
    try {
      const credential =
        provider === 'apple' ? (await appleCredential()).credential : await googleCredential();
      if (!credential) return;
      if (link && user) {
        const linked = await linkWithCredential(user, credential);
        useAccount.setState({ providers: linked.user.providerData.map((p) => p.providerId) });
      } else await signInWithCredential(getAuth(), credential);
    } finally {
      if (!getAuth().currentUser) useAccount.setState({ status: 'SignedOut' });
    }
  });
}
export function signOutAccount() {
  return action(async () => {
    await sync?.stop();
    sync = undefined;
    await iapManager.logOut();
    await authSDK().signOut(authSDK().getAuth());
  });
}
async function resumeSync(uid: string) {
  if (Platform.OS === 'ios') return;
  const { startSync } = await import('./sync');
  sync = startSync(uid, (error) => useAccount.setState({ error }));
}
export function retrySync() {
  if (Platform.OS === 'ios') return;
  if (sync) {
    sync.retry();
    return;
  }
  void action(async () => {
    const user = authSDK().getAuth().currentUser;
    if (!user) {
      await iapManager.logOut();
      useAccount.setState({ error: null });
      return;
    }
    await iapManager.logIn(user.uid);
    await resumeSync(user.uid);
  });
}
export function deleteAccount() {
  return action(async () => {
    const { getAuth, reauthenticateWithCredential, deleteUser } = authSDK();
    const user = getAuth().currentUser;
    if (!user) return;
    const apple = user.providerData.some((p) => p.providerId === 'apple.com');
    if (apple && Platform.OS !== 'ios')
      throw new Error('Delete this Apple-linked account on an iPhone.');
    const response = apple ? await appleCredential() : null;
    const credential = response?.credential ?? (await googleCredential());
    if (!credential) return;
    await reauthenticateWithCredential(user, credential);
    deleting = true;
    useAccount.setState({ status: 'Deleting' });
    await sync?.stop();
    sync = undefined;
    try {
      const { deleteRemoteData } = await import('./sync');
      await deleteRemoteData(user.uid);
      if (response?.code) await getAuth().revokeToken(response.code);
      await deleteUser(user);
      useAccount.setState({ uid: null, providers: [], status: 'SignedOut' });
      await iapManager.logOut();
    } finally {
      deleting = false;
      if (getAuth().currentUser) {
        useAccount.setState({ status: 'SignedIn' });
        await resumeSync(user.uid);
      }
    }
  });
}
