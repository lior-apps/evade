#!/usr/bin/env python3
"""Build/verify an upload-signed AAB; credentials stay in the main Evade checkout."""
import base64
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import stat
import subprocess
import zipfile


def main():
    project = Path(__file__).resolve().parent.parent
    common = subprocess.check_output(
        ['git', 'rev-parse', '--git-common-dir'], cwd=project, text=True
    ).strip()
    local = (project / common).resolve().parent / '.local'
    local.mkdir(mode=0o700, exist_ok=True)
    local.chmod(0o700)
    keystore = local / 'android-upload.jks'
    config_path = local / 'android-upload.json'
    java_home = os.environ.get('JAVA_HOME')
    if not java_home:
        raise RuntimeError('Set JAVA_HOME to the installed JDK 21 before running this script.')
    keytool = Path(java_home) / 'bin/keytool'
    jarsigner = Path(java_home) / 'bin/jarsigner'
    assert keytool.is_file() and jarsigner.is_file(), 'JDK signing tools are missing'
    assert (project / 'android/gradlew').is_file(), 'Run Expo Android prebuild first'
    lock_path = local / 'android-upload.lock'
    lock = os.open(lock_path, os.O_CREAT | os.O_RDWR, 0o600)
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    try:
        if keystore.exists() != config_path.exists():
            raise RuntimeError('Incomplete existing upload-key setup; inspect it without overwriting files.')
        if not keystore.exists():
            password = secrets.token_urlsafe(32)
            config = {'keystore': str(keystore), 'alias': 'evade-upload',
                      'storePassword': password, 'keyPassword': password}
            fd = os.open(config_path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
            with os.fdopen(fd, 'w') as stream:
                json.dump(config, stream)
            creation_env = {**os.environ, 'EVADE_UPLOAD_STORE_PASSWORD': password,
                            'EVADE_UPLOAD_KEY_PASSWORD': password}
            old_umask = os.umask(0o077)
            try:
                subprocess.run([
                    str(keytool), '-genkeypair', '-noprompt', '-storetype', 'PKCS12',
                    '-keystore', str(keystore), '-alias', 'evade-upload', '-keyalg', 'RSA',
                    '-keysize', '2048', '-validity', '10000',
                    '-dname', 'CN=Evade Upload, OU=Evade, O=Evade',
                    '-storepass:env', 'EVADE_UPLOAD_STORE_PASSWORD',
                    '-keypass:env', 'EVADE_UPLOAD_KEY_PASSWORD',
                ], env=creation_env, check=True, capture_output=True)
            finally:
                os.umask(old_umask)
            keystore.chmod(0o600)
        assert not keystore.is_symlink() and not config_path.is_symlink(), 'Signing files must be regular local files'
        for path in (keystore, config_path):
            assert stat.S_IMODE(path.stat().st_mode) == 0o600, 'Signing files must have mode 600'
        config = json.loads(config_path.read_text())
        assert Path(config.get('keystore', '')).name == keystore.name, 'Unexpected keystore filename'
        # The checkout moved from Web/evade to Web/apps/evade. Reuse the same key.
        config['keystore'] = str(keystore)
        assert config.get('alias') == 'evade-upload', 'Unexpected signing alias'
        assert all(isinstance(config.get(name), str) and config[name]
                   for name in ('storePassword', 'keyPassword')), 'Required signing credentials are missing'
        env = {**os.environ,
               'EVADE_UPLOAD_STORE_PASSWORD': config['storePassword'],
               'EVADE_UPLOAD_KEY_PASSWORD': config['keyPassword'],
               'ORG_GRADLE_PROJECT_android.injected.signing.store.file': str(keystore),
               'ORG_GRADLE_PROJECT_android.injected.signing.store.password': config['storePassword'],
               'ORG_GRADLE_PROJECT_android.injected.signing.key.alias': config['alias'],
               'ORG_GRADLE_PROJECT_android.injected.signing.key.password': config['keyPassword'],
               'ORG_GRADLE_PROJECT_android.injected.signing.store.type': 'pkcs12'}
        certificate = subprocess.check_output([
            str(keytool), '-exportcert', '-keystore', str(keystore), '-alias', config['alias'],
            '-storepass:env', 'EVADE_UPLOAD_STORE_PASSWORD',
        ], env=env, stderr=subprocess.PIPE)
        subject = subprocess.check_output([
            str(keytool), '-list', '-v', '-keystore', str(keystore), '-alias', config['alias'],
            '-storepass:env', 'EVADE_UPLOAD_STORE_PASSWORD',
        ], env=env, stderr=subprocess.PIPE).lower()
        assert b'androiddebug' not in subject and b'android debug' not in subject, 'Debug certificate rejected'
        key_size = re.search(rb'(\d+)-bit rsa key', subject)
        assert key_size and int(key_size[1]) >= 2048, 'Upload signing key must be RSA 2048 bits or stronger'
        # Every ABI for the store, stated here: ~/.gradle/gradle.properties makes other builds arm64 only (2026-12-13).
        subprocess.run(['./gradlew', ':app:bundleRelease', ':app:assembleRelease', '--console=plain', '--stacktrace',
                        '-PreactNativeArchitectures=armeabi-v7a,arm64-v8a,x86,x86_64'],
                       cwd=project / 'android', env=env, check=True)
        bundle = project / 'android/app/build/outputs/bundle/release/app-release.aab'
        with zipfile.ZipFile(bundle) as archive:
            assert archive.testzip() is None, 'Bundle ZIP integrity failed'
            assert {'BundleConfig.pb', 'base/manifest/AndroidManifest.xml'} <= set(archive.namelist()), 'Invalid AAB structure'
        subprocess.run([
            str(jarsigner), '-verify', '-strict', '-keystore', str(keystore),
            '-storepass:env', 'EVADE_UPLOAD_STORE_PASSWORD', str(bundle),
        ], env=env, check=True)
        public_cert = subprocess.check_output([
            str(keytool), '-printcert', '-jarfile', str(bundle), '-rfc',
        ], env=env, stderr=subprocess.PIPE)
        certificates = re.findall(b'-----BEGIN CERTIFICATE-----(.*?)-----END CERTIFICATE-----', public_cert, re.S)
        assert len(certificates) == 1, 'Expected exactly one self-signed upload certificate'
        assert base64.b64decode(certificates[0]) == certificate, 'Bundle signer does not match the persistent upload key'
        apk = project / 'android/app/build/outputs/apk/release/app-release.apk'
        sdk = Path(os.environ['ANDROID_HOME'])
        build_tools = sorted((sdk / 'build-tools').iterdir(), key=lambda p: tuple(int(n) for n in p.name.split('.')))[-1]
        apk_signature = subprocess.check_output([
            str(build_tools / 'apksigner'), 'verify', '--verbose', '--print-certs', str(apk)
        ], env=env, text=True)
        assert hashlib.sha256(certificate).hexdigest() in apk_signature, 'APK signer differs from upload key'
        app = json.loads((project / 'app.json').read_text())['expo']
        destination = project / f"build/android-{app['version']}-build{app['android']['versionCode']}"
        destination.mkdir(parents=True, exist_ok=True)
        shutil.copy2(bundle, destination / 'evade-release.aab')
        shutil.copy2(apk, destination / 'evade-release.apk')
        machine = project / 'app-machine'
        if not (machine / 'changelog.py').is_file():
            machine = Path(os.environ.get('APP_MACHINE') or project.parent / 'app-machine')
        notes = subprocess.check_output(
            ['python3', machine / 'changelog.py', 'play', project, app['version']], text=True
        )
        (destination / 'release-notes.txt').write_text(notes)
        proof = {'apk': str(destination / 'evade-release.apk'),
                 'apkSHA256': hashlib.sha256(apk.read_bytes()).hexdigest(),
                 'artifact': str(destination / 'evade-release.aab'), 'sha256': hashlib.sha256(bundle.read_bytes()).hexdigest(),
                 'signerSHA256': hashlib.sha256(certificate).hexdigest(),
                 'alias': config['alias'], 'signatureVerified': True, 'androidDebugSigner': False}
        (local / 'android-upload-proof.json').write_text(json.dumps(proof, indent=2) + '\n')
        (local / 'android-upload-proof.json').chmod(0o600)
        print(json.dumps(proof, indent=2))
    finally:
        os.close(lock)


if __name__ == '__main__':
    main()
