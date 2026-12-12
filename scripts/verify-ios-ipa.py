from pathlib import Path
import hashlib, json, plistlib, subprocess, sys, zipfile
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path('build/ios-1.1.2-build7').resolve()
ipa=root/'app-store/evade.ipa'
output=root/'verified-ipa'
with zipfile.ZipFile(ipa) as z:
    assert z.testzip() is None
    z.extractall(output)
app=next((output/'Payload').glob('*.app'))
info=plistlib.loads((app/'Info.plist').read_bytes())
app_config=json.loads(Path('app.json').read_text())['expo']
assert b'com.liorpolak.evade.highscore' in (app/'main.jsbundle').read_bytes()
assert (info['CFBundleShortVersionString'],info['CFBundleVersion'])==(app_config['version'],app_config['ios']['buildNumber'])
assert info['UIDeviceFamily']==[1,2]
assert set(info['UISupportedInterfaceOrientations'])=={'UIInterfaceOrientationPortrait','UIInterfaceOrientationPortraitUpsideDown','UIInterfaceOrientationLandscapeLeft','UIInterfaceOrientationLandscapeRight'}
assert set(info.get('UISupportedInterfaceOrientations~ipad', info['UISupportedInterfaceOrientations']))==set(info['UISupportedInterfaceOrientations'])
assert info['UIApplicationSupportsIndirectInputEvents'] is True
assert b'EvadeInputView\x00' in (app/info['CFBundleExecutable']).read_bytes(), 'Native input view was not compiled'
entitlements=plistlib.loads(subprocess.check_output(['codesign','-d','--entitlements',':-',str(app)],stderr=subprocess.DEVNULL))
assert entitlements['com.apple.developer.applesignin']==['Default']
config=json.loads(Path('app.json').read_text())['expo']['ios']['privacyManifests']
checks=[]
for p in sorted(output.rglob('PrivacyInfo.xcprivacy')):
    manifest=plistlib.loads(p.read_bytes())
    tracking=manifest.get('NSPrivacyTracking')
    domains=manifest.get('NSPrivacyTrackingDomains',[])
    assert not (tracking is True and not domains), f'tracking without domains: {p}'
    assert not (domains and tracking is not True), f'domains without tracking: {p}'
    checks.append({'path':str(p.relative_to(output)),'tracking':tracking,'domains':domains})
assert checks
own=plistlib.loads((app/'PrivacyInfo.xcprivacy').read_bytes())
assert 'NSPrivacyTracking' not in own and 'NSPrivacyTrackingDomains' not in own
assert own['NSPrivacyCollectedDataTypes']==config['NSPrivacyCollectedDataTypes']
subprocess.run(['codesign','--verify','--deep','--strict',str(app)],check=True)
profile=plistlib.loads(subprocess.check_output(['security','cms','-D','-i',str(app/'embedded.mobileprovision')]))
assert not profile.get('ProvisionedDevices') and not profile.get('ProvisionsAllDevices')
assert not profile['Entitlements'].get('get-task-allow')
assert profile['TeamIdentifier']==['KQU2J94F2F']
assert profile['Entitlements'].get('com.apple.developer.game-center') is True
entitlements=plistlib.loads(subprocess.check_output(['codesign','-d','--entitlements',':-',str(app)],stderr=subprocess.DEVNULL))
assert entitlements.get('com.apple.developer.game-center') is True
assert profile['Entitlements']['application-identifier']=='KQU2J94F2F.com.liorpolak.evade'
assert profile['Entitlements']['com.apple.developer.applesignin']==['Default']
proof={'path':str(ipa),'bytes':ipa.stat().st_size,'sha256':hashlib.sha256(ipa.read_bytes()).hexdigest(),'version':info['CFBundleShortVersionString'],'buildNumber':info['CFBundleVersion'],'manifestCount':len(checks),'invalidManifests':0,'ownTrackingKeysAbsent':True,'collectedDataTypesPreserved':True,'signatureVerified':True,'appStoreDistributionProfileVerified':True,'gameCenterEntitlementVerified':True,'gameCenterIdBundled':True,'manifests':checks}
(root/'ipa-verification.json').write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps({k:v for k,v in proof.items() if k!='manifests'},indent=2))
