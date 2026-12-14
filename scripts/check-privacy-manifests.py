#!/usr/bin/env python3
"""Walk every PrivacyInfo.xcprivacy in an .ipa or a built .app and fail on invalid tracking information
(ITMS-91064): NSPrivacyTracking true with no NSPrivacyTrackingDomains, or domains without tracking true.

Usage: scripts/check-privacy-manifests.py <path to .ipa or .app>
"""
import os
import plistlib
import sys
import zipfile


def manifests(path):
    if path.endswith(".ipa"):
        with zipfile.ZipFile(path) as z:
            for name in z.namelist():
                if name.endswith("PrivacyInfo.xcprivacy"):
                    yield name, z.read(name)
    else:
        for root, _, files in os.walk(path):
            for f in files:
                if f == "PrivacyInfo.xcprivacy":
                    full = os.path.join(root, f)
                    with open(full, "rb") as fh:
                        yield os.path.relpath(full, path), fh.read()


def main():
    if len(sys.argv) != 2 or not os.path.exists(sys.argv[1]):
        sys.exit(__doc__)
    bad, count = [], 0
    for name, data in manifests(sys.argv[1]):
        count += 1
        plist = plistlib.loads(data)
        tracking = plist.get("NSPrivacyTracking") is True
        domains = plist.get("NSPrivacyTrackingDomains") or []
        if tracking and not domains:
            bad.append(f"{name}: NSPrivacyTracking true with no NSPrivacyTrackingDomains")
        if domains and not tracking:
            bad.append(f"{name}: NSPrivacyTrackingDomains without NSPrivacyTracking true")
    if count == 0:
        sys.exit(f"no PrivacyInfo.xcprivacy found in {sys.argv[1]}")
    for line in bad:
        print(line, file=sys.stderr)
    if bad:
        sys.exit(1)
    print(f"privacy manifests OK: {count} checked")


main()
