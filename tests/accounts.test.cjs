const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');
function setup({ platform = 'android' } = {}) {
  let user = null,
    authListener;
  const calls = [];
  const auth = {
    get currentUser() {
      return user;
    },
    revokeToken: async () => calls.push('revoke-apple'),
  };
  const sdk = {
    getAuth: () => auth,
    onAuthStateChanged: (_, fn) => {
      authListener = fn;
      return () => calls.push('stop-auth');
    },
    AppleAuthProvider: { credential: () => 'apple-credential' },
    GoogleAuthProvider: { credential: () => 'google-credential' },
    signInWithCredential: async (_, credential) => {
      calls.push('firebase-sign-in');
      user = {
        uid: 'uid-1',
        providerData: [
          { providerId: credential === 'apple-credential' ? 'apple.com' : 'google.com' },
        ],
      };
      authListener(user);
    },
    linkWithCredential: async (u) => {
      calls.push('link-google');
      u.providerData.push({ providerId: 'google.com' });
      return { user: u };
    },
    signOut: async () => {
      calls.push('firebase-sign-out');
      user = null;
      authListener(null);
    },
    reauthenticateWithCredential: async () => calls.push('reauth'),
    deleteUser: async () => {
      calls.push('delete-auth');
      user = null;
      authListener(null);
    },
  };
  const imports = accountImports({ platform, sdk, calls });
  const exports = loadAccount(imports);
  return {
    ...exports,
    calls,
    sdk,
    setSession: (next) => {
      user = next;
      authListener(next);
    },
  };
}
test('optional account starts signed out and never starts a provider or RevenueCat identity', async () => {
  const s = setup();
  const stop = await s.initializeAccounts();
  assert.equal(s.useAccount.getState().status, 'SignedOut');
  assert.deepEqual(s.calls, []);
  stop();
});
test('Google sign-in starts RevenueCat identity before sync; sign-out stops sync and preserves device data', async () => {
  const s = setup();
  await s.initializeAccounts();
  await s.signIn('google');
  assert.equal(s.useAccount.getState().uid, 'uid-1');
  assert.deepEqual(s.calls, ['firebase-sign-in', 'rc-in:uid-1', 'start-sync']);
  await s.signOutAccount();
  assert.deepEqual(s.calls.slice(-3), ['stop-sync', 'rc-out', 'firebase-sign-out']);
  assert.equal(s.useAccount.getState().status, 'SignedOut');
});
test('Android can link Google to a restored account', async () => {
  const s = await restored('android', 'apple.com');
  await s.signIn('google', true);
  assert.equal(s.useAccount.getState().uid, 'uid-1');
  assert.deepEqual([...s.useAccount.getState().providers].sort(), ['apple.com', 'google.com']);
  assert.ok(!s.calls.includes('firebase-sign-in'));
});
async function restored(platform, providerId) {
  const s = setup({ platform });
  await s.initializeAccounts();
  s.setSession({ uid: 'uid-1', providerData: [{ providerId }] });
  await new Promise(setImmediate);
  assert.equal(s.useAccount.getState().uid, 'uid-1');
  return s;
}
test('iOS blocks login, linking and sync but allows legacy Google deletion', async () => {
  const s = await restored('ios', 'google.com');
  await s.signIn('google');
  await s.signIn('google', true);
  await s.signIn('apple');
  s.retrySync();
  await new Promise(setImmediate);
  assert.deepEqual(s.calls, []);
  await s.deleteAccount();
  assert.deepEqual(s.calls, ['reauth', 'delete-remote', 'delete-auth']);
  assert.equal(s.useAccount.getState().status, 'SignedOut');
});
test('iOS deletion failure leaves deletion available without restarting sync', async () => {
  const s = await restored('ios', 'google.com');
  s.sdk.deleteUser = async () => {
    throw new Error('offline');
  };
  await s.deleteAccount();
  assert.equal(s.useAccount.getState().status, 'SignedIn');
  assert.ok(s.useAccount.getState().error);
  assert.deepEqual(s.calls, ['reauth', 'delete-remote']);
});
test('legacy Apple deletion revokes Apple before removing auth', async () => {
  const s = await restored('ios', 'apple.com');
  await s.deleteAccount();
  assert.deepEqual(s.calls, [
    'apple-provider',
    'reauth',
    'delete-remote',
    'revoke-apple',
    'delete-auth',
  ]);
  assert.equal(s.useAccount.getState().status, 'SignedOut');
});
test('Google deletion on Android needs no Apple operation', async () => {
  const s = setup({ platform: 'android' });
  await s.initializeAccounts();
  await s.signIn('google');
  s.calls.length = 0;
  await s.deleteAccount();
  assert.deepEqual(s.calls, ['reauth', 'stop-sync', 'delete-remote', 'delete-auth', 'rc-out']);
});
test('failed remote deletion keeps auth and local data and resumes sync', async () => {
  const s = setup();
  await s.initializeAccounts();
  await s.signIn('google');
  // Replace the live shell effect, leaving provider and account code real.
  s.sdk.deleteUser = async () => {
    throw new Error('offline');
  };
  await s.deleteAccount();
  assert.equal(s.useAccount.getState().status, 'SignedIn');
  assert.equal(s.calls.at(-1), 'start-sync');
  assert.ok(s.useAccount.getState().error);
  assert.ok(!s.calls.includes('rc-out'));
});

function accountImports({ platform, sdk, calls }) {
  let purchasesUser = null;
  return {
    zustand: require('zustand'),
    'react-native': { Platform: { OS: platform } },
    '../config/flags': { getRemoteFlags: () => ({ ff_accounts: true }), isUITest: () => false },
    '../utils/environment': { isWeb: false, isExpoGo: false },
    './progress': { startProgressTracking: async () => () => {} },
    './sync': {
      startSync: () => {
        calls.push('start-sync');
        return { stop: async () => calls.push('stop-sync'), retry: () => calls.push('retry-sync') };
      },
      deleteRemoteData: async () => calls.push('delete-remote'),
    },
    '../iap/iapManager': {
      iapManager: {
        logIn: async (uid) => {
          purchasesUser = uid;
          calls.push(`rc-in:${uid}`);
        },
        logOut: async () => {
          if (purchasesUser) calls.push('rc-out');
          purchasesUser = null;
        },
      },
    },
    '@react-native-firebase/auth': sdk,
    '@react-native-google-signin/google-signin': {
      GoogleSignin: {
        configure() {},
        hasPlayServices: async () => {},
        signIn: async () => ({ type: 'success', data: { idToken: 'fixture' } }),
      },
    },
    '@invertase/react-native-apple-authentication': {
      appleAuth: {
        Operation: { LOGIN: 1 },
        Scope: { EMAIL: 1, FULL_NAME: 2 },
        performRequest: async () => {
          calls.push('apple-provider');
          return { identityToken: 'fixture', nonce: 'fixture', authorizationCode: 'fixture' };
        },
      },
    },
  };
}

function loadAccount(imports) {
  const exports = {};
  vm.runInNewContext(
    ts.transpileModule(readFileSync('src/account/account.ts', 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText,
    {
      exports,
      require: (name) => {
        assert.ok(name in imports, name);
        return imports[name];
      },
      console,
    },
  );
  return exports;
}

test('Firebase session removal logs out purchases and stops sync without a provider prompt', async () => {
  const s = setup();
  await s.initializeAccounts();
  await s.signIn('google');
  s.calls.length = 0;
  s.setSession(null);
  for (let i = 0; i < 10; i++) await new Promise(setImmediate);
  assert.deepEqual(s.calls, ['stop-sync', 'rc-out']);
  assert.equal(s.useAccount.getState().status, 'SignedOut');
});
