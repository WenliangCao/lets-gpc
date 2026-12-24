# Let's GPC

[![Release](https://img.shields.io/github/v/release/WenliangCao/lets-gpc)](https://github.com/WenliangCao/lets-gpc/releases)
[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/ckmmgmllopcmflfebjhgnchodkdakdig?label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/lets-gpc/ckmmgmllopcmflfebjhgnchodkdakdig)
[![Chrome Web Store Users](https://img.shields.io/chrome-web-store/users/ckmmgmllopcmflfebjhgnchodkdakdig)](https://chromewebstore.google.com/detail/lets-gpc/ckmmgmllopcmflfebjhgnchodkdakdig)
[![Tests](https://github.com/WenliangCao/lets-gpc/actions/workflows/test.yml/badge.svg)](https://github.com/WenliangCao/lets-gpc/actions/workflows/test.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

**English** | [简体中文](README.zh-CN.md)

A zero-dependency Manifest V3 extension for Chrome 145+ to send Global Privacy Control (GPC), manage top-level site exceptions and check the signal on the current page.

[Install Let's GPC from the Chrome Web Store](https://chromewebstore.google.com/detail/lets-gpc/ckmmgmllopcmflfebjhgnchodkdakdig). Versioned packages remain available from [GitHub Releases](https://github.com/WenliangCao/lets-gpc/releases), and the source directory can also be loaded directly for development.

## What is GPC?

Global Privacy Control (GPC) is a proposed standard mechanism for a person to tell websites and services: **please do not sell or share my personal information with third parties, and do not use it for cross-context targeted advertising**.

The signal is deliberately simple:

- An HTTP request carries `Sec-GPC: 1`.
- Page JavaScript can read `navigator.globalPrivacyControl === true`.
- The preference belongs to the user's browser context, rather than being reselected on every website.

The [W3C GPC specification](https://www.w3.org/TR/gpc/) describes this as a user preference signal that websites and services can process in the context of applicable law and their relationship with the user. It does not turn a browser into a legal enforcement system.

### What GPC is not

GPC is not an ad blocker, cookie cleaner, consent-banner auto-clicker, or data-deletion request. It does not promise that every website will honor the preference, and it does not exercise every privacy right in every jurisdiction. It communicates intent; the recipient determines the response it is required or willing to make.

## Using 0.2.0

Availability of [Chrome’s native GPC setting](https://support.google.com/chrome/answer/18797212) depends on the region and profile. The extension works independently. Exceptions affect only this extension. A browser signal remains active even when the extension is paused.

- **Signal check.** The popup shows the configured rule and page API separately. Expand the check to compare Chrome’s isolated-world value, host access, network rule and script registration. Local checks cannot establish what a server received.
- **Changing preferences.** Existing supported documents keep their previous preference where possible. Tabs marked ↻ can be reloaded individually or together after confirmation. Save edits first. Exceptions cover the top-level domain and its subdomains, regardless of the resource destination.
- **Site declaration.** Opening the popup checks the current origin’s `/.well-known/gpc.json` independently of local checks. The request omits credentials, rejects redirects and has a 64 KiB limit and 2.5 second timeout. Regular tabs reuse results for 60 seconds per origin and tab. Recheck bypasses the cache. A declaration cannot verify compliance.
- **Local history.** Visited and resource domains are separately opt-in. The popup reads existing Resource Timing entries on demand. Incognito windows skip automatic history and declaration caching. Choose manual cleanup or 7, 30 or 90 days. Cleanup runs opportunistically on startup, navigation and UI activity and preserves exceptions. Search covers all 5,000 possible entries and renders up to 500 matches.
- **Upgrading.** Existing records and exceptions remain available. Import v1 backups from 0.1.x without enabling history. Exports use v2. [Chrome removed Topics](https://privacysandbox.google.com/private-advertising/topics), so 0.2.0 drops the `privacy` permission and no longer manages Topics on older versions either.
- English and Simplified Chinese, system, light and dark themes. No telemetry, remote code or runtime dependencies. Packaging enforces a 50,000-byte ZIP limit.

## Install

For regular use, [add Let's GPC from the Chrome Web Store](https://chromewebstore.google.com/detail/lets-gpc/ckmmgmllopcmflfebjhgnchodkdakdig) to receive automatic updates.

### Install locally

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. For a source install, select this repository's `extension` directory. For a release install, extract the versioned archive (for example, `lets-gpc-v0.2.0.zip`) and select the extracted directory.

Chrome 145 is the minimum version because site exceptions rely on `excludedTopDomains`, introduced in that version.

## Verify and package

No dependency installation is required:

```sh
npm test
npm run package
```

The test suite combines pure-function and manifest checks with a real-Chrome integration test covering the network signal, page API, site exceptions, native GPC modes, document transitions, storage workflows, localized UI, and release-package constraints.

Set `CHROME_BINARY` to use a specific Chrome/Chromium executable. Set `UI_SCREENSHOT_DIR` to save real rendered popup and options screenshots during the integration test.

## W3C coverage and limits

Against the [W3C Working Draft](https://www.w3.org/TR/gpc/) and [editor’s draft](https://w3c.github.io/gpc/), 0.2.0 provides a boolean at `document_start` in supported top-level HTTP(S) documents. A dynamic DNR rule uses `set` for one `Sec-GPC: 1`. When disabled it adds no header and never removes a signal supplied elsewhere.

- Main-frame navigation uses the new preference. Tab-scoped session rules retain the earlier choice for existing subrequests. Chrome cannot switch rules atomically with document commit. Early subrequests, back-forward cache restores and traffic without a tab association can diverge.
- Same-origin frames inherit the top value. With exceptions or pending reloads, cross-origin frames receive an asynchronous update that can arrive after their first script.
- MV3 cannot supply `WorkerNavigator.globalPrivacyControl` before every Dedicated, Shared and Service Worker starts or reliably restart site Service Workers. These properties depend on Chrome.
- Chrome internal pages, the Web Store, withheld permissions, non-configurable properties, policy and other extensions can affect results. Full browser-level conformance cannot be guaranteed.

## License

Licensed under the [Apache License 2.0](LICENSE). It includes an explicit contributor patent grant and patent-litigation termination provision. Apache-2.0 also permits commercial use and redistribution when its conditions are followed.

## Privacy

Read the public [Let's GPC Privacy Policy](https://wenliangcao.github.io/lets-gpc/). The extension has no telemetry or developer-operated backend; its limited domain records and settings stay in Chrome local storage.

## Primary references

- [W3C Global Privacy Control](https://www.w3.org/TR/gpc/)
- [Global Privacy Control project](https://globalprivacycontrol.org/)
- [Chrome Declarative Net Request API](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- [Chrome Scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting)
