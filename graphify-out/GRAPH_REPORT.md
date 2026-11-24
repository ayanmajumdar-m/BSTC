# Graph Report - BSTC  (2026-11-24)

## Corpus Check
- 206 files · ~764,415 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 54 file(s) not represented in the graph (top: .xml 12, .ttf 11, (none) 10)

## Summary
- 2051 nodes · 5371 edges · 138 communities (90 shown, 48 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 170 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- BodyText
- connectSSE
- collapsible.tsx
- validate-coverage-ledger.cjs
- mockWallet.ts
- ui/index.ts
- theme/index.ts
- spacing
- iOS AppDelegate
- react
- setLiveState
- Android Adaptive Icons
- bstc_wallet_src_theme_index_typography
- initGlobalBar
- renderDesignVisual
- Android MainApplication
- Android MainActivity
- SegmentedControl.tsx
- wallet-state.tsx
- mountSvelteComponentVariant
- ui/index.ts
- Tab Navigation Icons
- applyEditing
- WalletManager
- Branding Assets
- Animated Splash Overlay
- Animated Splash Overlay (Web)
- TypeScript Config
- AesGcmCrypto
- WalletManagerInstrumentedTest.kt
- onAnnotDown
- Token Management
- BstcWalletCoreInstrumentedTest.kt
- Graphify Agent Rules
- WalletStorageInstrumentedTest.kt
- MainActivity.kt
- validate-coverage-ledger.test.cjs
- generate_viewer.py
- Android Build Script
- Android Monochrome App Icon (xxhdpi)
- react
- Android App Icon Round (xxxhdpi)
- BstcWalletModule
- startVoice
- Android Launcher Foreground (mdpi)
- Android Launcher Icon Monochrome (hdpi)
- Android Launcher Icon Monochrome (mdpi)
- collectUnitErrors
- iOS Bridging Header
- Android Build Script
- Bstc Wallet Types
- live-browser-ignores.js
- scripts
- list-components.js
- external-link.tsx
- resolveLiveInjectionAnchor
- BstcWalletModule
- fetch.js
- interface
- showToast
- preflightJsonText
- buildCyclingRow
- Android Launcher Icon hdpi - Blue sky background with white/blue upward chevron logo
- actOnAgentTarget
- start-server.sh
- React Logo (Cyan atom icon, React Native branding)
- idea-refine.sh
- find-polluter.sh
- Android Round Launcher Icon hdpi - Circular blue icon with upward chevron
- Expo Logo Image
- Android App Icon Monochrome (xxhdpi)
- Android App Icon Round (xxhdpi)
- Android App Icon Monochrome (xxxhdpi)
- Android App Icon Round (xxxhdpi)
- Android Launcher Icon Background mdpi
- Android Launcher Foreground mdpi
- Android Launcher Icon Monochrome hdpi
- Android Launcher Icon Monochrome mdpi
- live-browser.js
- snapshot-android.sh
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- scripts/package.json
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- interface
- init
- focusSteerChat
- check-static.sh
- snapshot-ios.sh
- snapshot-web.sh
- clean-fixture.sh
- latest-sdk.sh
- make-fixture.sh
- make-workspace.sh
- syncSteerQueueHint
- toggleDesignPanel

## God Nodes (most connected - your core abstractions)
1. `react-native` - 81 edges
2. `useWalletState()` - 61 edges
3. `react` - 49 edges
4. `expo-router` - 46 edges
5. `BodyText()` - 44 edges
6. `WalletManager` - 34 edges
7. `connectSSE()` - 34 edges
8. `Icon()` - 34 edges
9. `resumeSession()` - 33 edges
10. `setLiveState()` - 33 edges

## Surprising Connections (you probably didn't know these)
- `BSTC Splash Screen Logo (hdpi) - White Chevron/Caret on Dark` --conceptually_related_to--> `Obsidian Terminal Design System`  [INFERRED]
  bstc-wallet/android/app/src/main/res/drawable-hdpi/splashscreen_logo.png → README.md
- `BSTC Wallet Root README` --semantically_similar_to--> `BSTC Wallet README`  [EXTRACTED] [semantically similar]
  README.md → bstc-wallet/README.md
- `BSTC Splash Screen Logo (hdpi) - White Chevron/Caret on Dark` --semantically_similar_to--> `BSTC Splash Screen Logo (mdpi)`  [INFERRED] [semantically similar]
  bstc-wallet/android/app/src/main/res/drawable-hdpi/splashscreen_logo.png → bstc-wallet/android/app/src/main/res/drawable-mdpi/splashscreen_logo.png
- `BSTC Splash Screen Logo (hdpi) - White Chevron/Caret on Dark` --semantically_similar_to--> `BSTC Splash Screen Logo (xhdpi)`  [INFERRED] [semantically similar]
  bstc-wallet/android/app/src/main/res/drawable-hdpi/splashscreen_logo.png → bstc-wallet/android/app/src/main/res/drawable-xhdpi/splashscreen_logo.png
- `BSTC Splash Screen Logo (hdpi) - White Chevron/Caret on Dark` --semantically_similar_to--> `BSTC Splash Screen Logo (xxhdpi)`  [INFERRED] [semantically similar]
  bstc-wallet/android/app/src/main/res/drawable-hdpi/splashscreen_logo.png → bstc-wallet/android/app/src/main/res/drawable-xxhdpi/splashscreen_logo.png

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Expo Native Module Bridge + Kotlin + Trust Wallet Core Stack** — expo_native_module_bridge, trust_wallet_core_integration, bstc_wallet_concept [EXTRACTED 0.95]
- **Non-Custodial Security Model: Hardware Enclave + Web3 Approvals + Biometrics** — non_custodial_security_model, web3_dapp_approval_workflow, trust_wallet_core_integration [INFERRED 0.85]
- **Android Adaptive Launcher Icon Density Set (hdpi/mdpi)** — bstc_wallet_android_ic_launcher_hdpi, bstc_wallet_android_ic_launcher_foreground_hdpi, bstc_wallet_android_ic_launcher_background_hdpi [INFERRED 0.90]

## Communities (138 total, 48 thin omitted)

### Community 0 - "BodyText"
Cohesion: 0.07
Nodes (42): AppTabs(), Avatar(), AvatarProps, styles, CardProps, CardVariant, styles, IconProps (+34 more)

### Community 1 - "connectSSE"
Cohesion: 0.06
Nodes (76): abortSvelteComponentInjection(), applyParamDefaults(), applyParamValue(), applySavedParamValues(), applySavedSessionMeta(), buildParamsPanel(), clampVariantIndex(), clearHandled() (+68 more)

### Community 2 - "collapsible.tsx"
Cohesion: 0.06
Nodes (67): styles, BuyScreen(), styles, styles, styles, TransactionDetailScreen(), AccountCreatedScreen(), styles (+59 more)

### Community 3 - "validate-coverage-ledger.cjs"
Cohesion: 0.12
Nodes (22): ATTEMPT_FIELDS, ATTEMPT_STATUSES, createErrorList(), fs, hasOwn(), hasValidSemanticFields(), hasValidUnicodeScalarValues(), hasVisibleProse() (+14 more)

### Community 4 - "mockWallet.ts"
Cohesion: 0.06
Nodes (29): DateGroup, FILTER_SEGMENTS, HistoryScreen(), styles, CATEGORIES, styles, Web3Screen(), MessageSigningScreen() (+21 more)

### Community 5 - "ui/index.ts"
Cohesion: 0.09
Nodes (53): RestoreBackupScreen(), styles, NotificationsScreen(), styles, MaliciousSignatureWarningScreen(), styles, styles, WelcomeScreen() (+45 more)

### Community 6 - "theme/index.ts"
Cohesion: 0.07
Nodes (54): canonicalKey(), append(), encode(), codePointLength(), collect(), collectDataLimitErrors(), collectFindingSemanticErrors(), collectSchemaErrors() (+46 more)

### Community 7 - "spacing"
Cohesion: 0.09
Nodes (53): ae(), be(), bt(), Ce(), Ct(), de(), dt(), _e() (+45 more)

### Community 8 - "iOS AppDelegate"
Cohesion: 0.09
Nodes (45): actionLabel(), bindConfigureCountPillTooltip(), bindConfigureInlineControlHover(), bindConfigureModifierPillHover(), buildConfigureActionControl(), buildConfigureCountControl(), buildConfigureRow(), buildConfigureSubmitButton() (+37 more)

### Community 9 - "react"
Cohesion: 0.26
Nodes (19): armPageChatForTyping(), buildSteerProcessingDots(), clearSteerAwaitTimer(), collapsePageChat(), expandPageChat(), focusPageChatInput(), initPageChat(), keepSteerPointerInside() (+11 more)

### Community 10 - "setLiveState"
Cohesion: 0.11
Nodes (59): applyEditing(), beginNewLiveConfiguration(), buildPickedAnchorSnapshot(), cancelEditing(), cancelEditingToPicking(), cancelInsertConfigure(), cleanup(), cleanupAcceptedSession() (+51 more)

### Community 11 - "Android Adaptive Icons"
Cohesion: 0.05
Nodes (54): dependencies, expo-clipboard@~57.0.2, expo-constants@~57.0.19, expo-dev-client@~57.0.21, expo-device@~57.0.2, expo-font@~57.0.4, expo-glass-effect@~57.0.3, expo-linking@~57.0.10 (+46 more)

### Community 12 - "bstc_wallet_src_theme_index_typography"
Cohesion: 0.10
Nodes (23): styles, WalletHomeScreen(), SelectTokenScreen(), styles, Divider(), DividerProps, styles, QuickAction() (+15 more)

### Community 13 - "initGlobalBar"
Cohesion: 0.20
Nodes (15): applyGlobalBarLabelState(), brandMarkSvg(), globalBarModeToggles(), hideAgentPollTooltip(), initGlobalBar(), makeIconBtn(), loadDetectScript(), onDetectMessage() (+7 more)

### Community 14 - "renderDesignVisual"
Cohesion: 0.10
Nodes (30): buildCollapsible(), buildListHtml(), buildRadiiModels(), cssSafe(), designEmptyMessage(), escapeHtml(), fontStack(), groupByKind() (+22 more)

### Community 15 - "Android MainApplication"
Cohesion: 0.14
Nodes (24): connect(), nextReconnectDelay(), reloadAfterRecovery(), sessionKey(), setStatus(), showTombstone(), websocketUrl(), createLiveBrowserSessionState() (+16 more)

### Community 16 - "Android MainActivity"
Cohesion: 0.15
Nodes (19): HintRow(), HintRowProps, styles, styles, ThemedText(), ThemedTextProps, ThemedView(), ThemedViewProps (+11 more)

### Community 17 - "SegmentedControl.tsx"
Cohesion: 0.08
Nodes (27): brandMarkup(), clients, CONTENT_DIR, crypto, debounceTimers, escapeHtmlText(), frameTemplate, fs (+19 more)

### Community 18 - "wallet-state.tsx"
Cohesion: 0.06
Nodes (65): BstcWalletModule, SignTransactionParams, SignTransactionResult, WalletInfo, WalletStatus, ChainConfig, ChainKey, CHAINS (+57 more)

### Community 19 - "mountSvelteComponentVariant"
Cohesion: 0.09
Nodes (32): acceptedDomAlreadyClean(), applyOriginalAttrsToSvelteAnchor(), clearHandledWrapperReloadStamp(), commitAcceptedSvelteComponentToDom(), commitAcceptedVariantToDom(), componentModuleCandidates(), deferredRecoverySuperseded(), describeMountFailure() (+24 more)

### Community 20 - "ui/index.ts"
Cohesion: 0.07
Nodes (26): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, package, predictiveBackGestureEnabled, reactCompiler (+18 more)

### Community 21 - "Tab Navigation Icons"
Cohesion: 0.17
Nodes (28): clearStoredManualApplyState(), fetchPendingCount(), handleManualEditActivity(), hidePendingApplyDock(), manualApplyLoadingText(), manualApplyStateKey(), manualEditEventForCurrentPage(), numberOrNull() (+20 more)

### Community 22 - "applyEditing"
Cohesion: 0.07
Nodes (38): addManualContextText(), canRestoreManualEditElement(), collectEditableTextRows(), visit(), collectManualContextPieces(), walk(), contextElementForManualEdit(), copyEditContainerContext() (+30 more)

### Community 24 - "Branding Assets"
Cohesion: 0.12
Nodes (5): AppDelegate, ReactNativeDelegate, Expo, React, ReactAppDependencyProvider

### Community 25 - "Animated Splash Overlay"
Cohesion: 0.09
Nodes (16): expo-image@~57.0.5, expo-splash-screen@~57.0.11, react-native-reanimated@4.5.1, react-native-worklets@0.10.1, glowKeyframe, keyframe, logoKeyframe, styles (+8 more)

### Community 26 - "Animated Splash Overlay (Web)"
Cohesion: 0.14
Nodes (18): createLiveBrowserDomHelpers(), activeElementDeep(), cloneWithoutChrome(), copyTextViaSelection(), cssId(), liveUiRoot(), makeFrozenAnchor(), own() (+10 more)

### Community 27 - "TypeScript Config"
Cohesion: 0.13
Nodes (20): Android Adaptive Icon Design (foreground + background layers), Android App Icon Background (xhdpi), Android App Icon Foreground (xhdpi), Android App Icon Monochrome (xhdpi), Android App Icon Round (xhdpi), Android App Icon (xhdpi), Android App Icon Background (xxhdpi), Android App Icon Foreground (xxhdpi) (+12 more)

### Community 28 - "AesGcmCrypto"
Cohesion: 0.12
Nodes (5): TrackingWalletStorage, TransientFailingStorage, AesGcmCrypto, EncryptedData, WalletStorage

### Community 30 - "onAnnotDown"
Cohesion: 0.13
Nodes (23): applyPlaceholderDimensions(), beginEditPin(), buildAnnotationsForCapture(), buildPinElement(), buildPlaceholderResizeHandles(), cancelEditingPin(), cursorForPlaceholderEdge(), finalizeEditingPin() (+15 more)

### Community 31 - "Token Management"
Cohesion: 0.17
Nodes (12): BSTC Splash Screen Logo (hdpi) - White Chevron/Caret on Dark, BSTC Splash Screen Logo (mdpi), BSTC Splash Screen Logo (xhdpi), BSTC Splash Screen Logo (xxhdpi), BSTC Splash Screen Logo (xxxhdpi), BSTC Wallet (Non-Custodial Crypto Wallet App), BSTC Wallet README, Expo Native Module Bridge (BstcWalletModule) (+4 more)

### Community 36 - "validate-coverage-ledger.test.cjs"
Cohesion: 0.11
Nodes (15): canonicalCoverageId(), encodeCanonicalRef(), LIMITS, archivedAttempt(), assert, fs, localCheck(), os (+7 more)

### Community 37 - "generate_viewer.py"
Cohesion: 0.25
Nodes (10): b64_img(), build_page(), load_json(), main(), render_config_card(), render_expectations(), render_iteration(), render_quality() (+2 more)

### Community 38 - "Android Build Script"
Cohesion: 0.22
Nodes (11): bootstrapPage(), getNewestScreen(), handleRequest(), isAuthorized(), isFullDocument(), isRegularFileInsideContentDir(), parseCookies(), pathnameOf() (+3 more)

### Community 39 - "Android Monochrome App Icon (xxhdpi)"
Cohesion: 0.25
Nodes (8): broadcast(), computeAcceptKey(), decodeFrame(), encodeFrame(), handleMessage(), handleUpgrade(), isAllowedWebSocketOrigin(), touchActivity()

### Community 41 - "react"
Cohesion: 0.08
Nodes (23): bstcDarkTheme, RootLayout(), RootNavigation(), QRScannerScreen(), styles, { width }, CURRENCIES, LANGUAGES (+15 more)

### Community 42 - "Android App Icon Round (xxxhdpi)"
Cohesion: 0.20
Nodes (10): Explore Tab Icon 2x (High-DPI), Explore Tab Icon 3x (High-DPI), Explore Tab Icon (Small black compass/book silhouette, navigation), History Tab Icon (White/transparent clock or list silhouette, transaction history navigation), Home Tab Icon 2x (High-DPI), Home Tab Icon 3x (High-DPI), Home Tab Icon (Small black house silhouette, home navigation), Settings Tab Icon (White/transparent gear or cogwheel silhouette, settings navigation) (+2 more)

### Community 43 - "BstcWalletModule"
Cohesion: 0.16
Nodes (3): BstcWalletModule, BstcWalletModule, ExpoModulesCore

### Community 44 - "startVoice"
Cohesion: 0.21
Nodes (15): applyConfigureBarChrome(), configureVoiceContext(), finishVoiceSession(), isEmbeddedPreviewBrowser(), releaseVoiceEngine(), startVoice(), steerSpeechRecognitionCtor(), steerVoiceContext() (+7 more)

### Community 45 - "Android Launcher Foreground (mdpi)"
Cohesion: 0.18
Nodes (7): exampleDirPath, fs, oldDirs, path, readline, rl, root

### Community 46 - "Android Launcher Icon Monochrome (hdpi)"
Cohesion: 0.16
Nodes (11): browserLauncherForPlatform(), chmodOwnerOnly(), companionUrl(), generateToken(), initialToken(), maybeOpenBrowser(), preferredPort(), randomPort() (+3 more)

### Community 47 - "Android Launcher Icon Monochrome (mdpi)"
Cohesion: 0.22
Nodes (9): App Favicon (Blue rounded-square with white A chevron logo), BSTC Wallet App Icon (Blue background, white A-shaped chevron logo, grid pattern), Logo Glow Effect (Soft blue radial glow, decorative background element), Splash Screen Icon (White A-shaped chevron logo on transparent background), Tutorial Web Screenshot (Expo starter app running on localhost:8081, showing Home/Explore/Doc tabs and app icon), Grid Pattern PNG (White grid overlay texture for iOS icon background), iOS Splash Screen Logo 2x (High-DPI, white A-shaped chevron), iOS Splash Screen Logo 3x (High-DPI, white A-shaped chevron) (+1 more)

### Community 48 - "collectUnitErrors"
Cohesion: 0.31
Nodes (17): collectUnitErrors(), escapeUnsafeDiagnosticCharacters(), isCanonicalRef(), isObject(), isOwnedArtifactPath(), isSafeAgentId(), isSafeRelativePath(), isVisibleText() (+9 more)

### Community 49 - "iOS Bridging Header"
Cohesion: 0.48
Nodes (5): combineGraphs(), extractDotBlocks(), extractGraphBody(), main(), renderToSvg()

### Community 50 - "Android Build Script"
Cohesion: 0.22
Nodes (8): compilerOptions, paths, strict, exclude, extends, include, @/assets/*, expo/tsconfig.base

### Community 51 - "Bstc Wallet Types"
Cohesion: 0.52
Nodes (6): command_has_server_id(), command_line_for_pid(), is_brainstorm_server(), mark_stopped(), read_expected_server_id(), stop-server.sh script

### Community 52 - "live-browser-ignores.js"
Cohesion: 0.52
Nodes (6): globToRegex(), matchesScope(), normalizeIgnoreRule(), normalizeIgnoreValue(), pageCandidates(), resolveDetectIgnores()

### Community 53 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, android, ios, lint, reset-project, start, test:ethereum, web

### Community 54 - "list-components.js"
Cohesion: 0.13
Nodes (10): buildRoot, composeComponents, composeModifiers, fs, path, pkgRoot, swiftuiComponents, swiftuiModifiers (+2 more)

### Community 55 - "external-link.tsx"
Cohesion: 0.40
Nodes (3): expo-web-browser@~57.0.3, Props, expo-web-browser

### Community 56 - "resolveLiveInjectionAnchor"
Cohesion: 0.62
Nodes (7): elementMatchesOriginalMarkup(), findLiveElementForOriginalMarkup(), findLiveElementFromAnchorSnapshot(), isUsableInjectionAnchor(), normalizeElementClassName(), parseOriginalMarkupElement(), resolveLiveInjectionAnchor()

### Community 57 - "BstcWalletModule"
Cohesion: 0.17
Nodes (3): BstcWalletModule, expo@~57.0.24, expo

### Community 58 - "fetch.js"
Cohesion: 0.16
Nodes (8): [tool, file, ...extra], CACHE_DIRECTORY, fetchCached(), getExpires(), hashUrl(), loadCacheEntry(), parseMaxAge(), saveCacheEntry()

### Community 59 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 61 - "showToast"
Cohesion: 0.12
Nodes (21): abandonForeignSession(), abandonSupersededGo(), captureAndEmit(), checkpointPayload(), compileShader(), copyToClipboard(), discardOrphanedSession(), dismissToast() (+13 more)

### Community 62 - "preflightJsonText"
Cohesion: 0.40
Nodes (11): JsonStructureError, preflightJsonText(), beginContainer(), beginString(), beginValue(), closeContainer(), countValue(), currentContainer() (+3 more)

### Community 63 - "buildCyclingRow"
Cohesion: 0.14
Nodes (20): buildCyclingRow(), closedClipPath(), closeTunePopover(), cycleVariant(), cyclingCounterText(), cyclingShownVariant(), ensureCyclingRenderable(), getVisibleVariantEl() (+12 more)

### Community 65 - "Android Launcher Icon hdpi - Blue sky background with white/blue upward chevron logo"
Cohesion: 0.50
Nodes (4): Android Launcher Icon Background hdpi - Light blue circular grid/safe zone guide, Android Launcher Foreground hdpi - Blue gradient upward chevron/caret logo mark, Android Launcher Icon hdpi - Blue sky background with white/blue upward chevron logo, Android Launcher Icon mdpi

### Community 66 - "actOnAgentTarget"
Cohesion: 0.29
Nodes (17): actOnAgentTarget(), agentTargetBusyReason(), agentTargetOverlayGone(), agentTargetTaken(), claimAgentTarget(), claimAndActOnAgentTarget(), declineAgentTargetBusy(), declineAgentTargetUnresolvable() (+9 more)

### Community 69 - "React Logo (Cyan atom icon, React Native branding)"
Cohesion: 0.67
Nodes (3): React Logo 2x (High-DPI cyan atom icon), React Logo 3x (High-DPI cyan atom icon), React Logo (Cyan atom icon, React Native branding)

### Community 90 - "live-browser.js"
Cohesion: 0.03
Nodes (103): absolutizeUrls(), applyLiveBarPreference(), applyPlaceholderSizingStyles(), averageRgb01(), bindEditBadgeProxy(), bufferToBase64(), buildColorModels(), buildInsertPlaceholderSnapshotFromDom() (+95 more)

### Community 95 - "snapshot-android.sh"
Cohesion: 0.53
Nodes (4): emulator_alive(), find_sdk_tool(), log_step(), snapshot-android.sh script

### Community 96 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 97 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 98 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 99 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 100 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 101 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 102 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 103 - "scripts/package.json"
Cohesion: 0.40
Nodes (4): name, private, type, version

### Community 104 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 105 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 106 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 107 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 108 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 109 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 110 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 111 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 112 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 113 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 114 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 115 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 116 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 117 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 118 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 119 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 120 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 121 - "init"
Cohesion: 0.22
Nodes (14): agentStatusText(), barPaletteForTheme(), designPanelCss(), detectPageTheme(), ensureAgentPollTooltip(), init(), initActionPicker(), initBar() (+6 more)

### Community 122 - "focusSteerChat"
Cohesion: 0.29
Nodes (12): attachSteerFocusDebug(), attachSteerFocusGuard(), clearSteerFocusRecoverTimer(), focusConfigureInput(), focusSteerChat(), notePagePointerDown(), pageHasHostTextSelection(), scheduleSteerFocusRecover() (+4 more)

### Community 131 - "syncSteerQueueHint"
Cohesion: 0.25
Nodes (8): agentHasWorkInFlight(), buildSteerQueueHint(), pageChatCollapsedWidthPx(), pageChatExpandedWidth(), steerQueuedBehindGeneration(), steerTimeoutMessage(), syncPageChatExpandedWidth(), syncSteerQueueHint()

### Community 133 - "toggleDesignPanel"
Cohesion: 1.00
Nodes (4): buildDesignHeader(), fetchDesignSystem(), renderDesignChrome(), toggleDesignPanel()

## Knowledge Gaps
- **49 isolated node(s):** `Expo Router File-Based Routing`, `RFC-6455`, `Expo`, `React`, `ReactAppDependencyProvider` (+44 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 581 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **48 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react-native` connect `react` to `BodyText`, `collapsible.tsx`, `mockWallet.ts`, `ui/index.ts`, `Android Adaptive Icons`, `bstc_wallet_src_theme_index_typography`, `Android MainActivity`, `wallet-state.tsx`, `Animated Splash Overlay`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **What connects `Expo Router File-Based Routing`, `RFC-6455`, `Expo` to the rest of the system?**
  _49 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `BodyText` be split into smaller, more focused modules?**
  _Cohesion score 0.06610169491525424 - nodes in this community are weakly interconnected._
- **Why does `viem` connect `wallet-state.tsx` to `Android Adaptive Icons`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Should `connectSSE` be split into smaller, more focused modules?**
  _Cohesion score 0.06491228070175438 - nodes in this community are weakly interconnected._
- **Why does `SEPOLIA_USDC_ADDRESS` connect `wallet-state.tsx` to `collapsible.tsx`, `mockWallet.ts`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `collapsible.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05853968253968254 - nodes in this community are weakly interconnected._