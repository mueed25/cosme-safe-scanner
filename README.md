# CosmeSafeScanner (CSS) 🔬

A professional cosmetic ingredient scanner mobile application built with React Native and Expo. Scan product ingredient labels using your camera, instantly identify harmful ingredients, and get safer alternatives — all 100% offline.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Install Dependencies](#2-install-dependencies)
  - [3. Configure Environment](#3-configure-environment)
- [Running the App](#running-the-app)
  - [Development Server](#development-server)
  - [Android Development Build](#android-development-build)
  - [iOS Development Build](#ios-development-build)
- [Building for Production](#building-for-production)
- [Project Structure](#project-structure)
- [Key Screens and Features](#key-screens-and-features)
- [Database and Ingredients](#database-and-ingredients)
- [Troubleshooting](#troubleshooting)
- [EAS Build Configuration](#eas-build-configuration)

---

## Overview

CosmeSafeScanner (CSS) allows users to photograph cosmetic product ingredient labels. The app uses on-device OCR (Optical Character Recognition) via ML Kit to extract text, then performs fuzzy matching against a database of 142+ known harmful cosmetic ingredients. Results are displayed instantly with risk levels, health concerns, and safer alternatives — no internet connection required.

---

## Features

- **Camera Scanning** — Capture ingredient labels directly from the camera
- **Gallery Import** — Select images from your photo library
- **Adjustable Crop Area** — Precisely crop the ingredient section before scanning
- **OCR Text Recognition** — On-device ML Kit text recognition (works offline)
- **Fuzzy Ingredient Matching** — Detects ingredient names even with OCR errors or variations
- **Risk Level Classification** — High / Medium / Low risk categorisation
- **Safer Alternatives** — Suggests safer ingredient substitutes for each harmful ingredient found
- **Product Recommendations** — Browse and search a curated database of safer cosmetic products
- **Product Detail View** — Full ingredient breakdown with safety ratings per product
- **100% Offline** — No data sent to any server; everything runs on-device
- **500+ Ingredient Database** — Comprehensive harmful ingredient reference list

---

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| React Native | 0.81.5 | Cross-platform mobile framework |
| Expo | ~54.0.27 | Development tooling and native modules |
| Expo Router | ~6.0.17 | File-based navigation |
| TypeScript | ~5.9.2 | Type safety |
| ML Kit Text Recognition | ^2.0.0 | On-device OCR |
| Expo Camera | ~17.0.10 | Camera access |
| Expo Image Manipulator | ~14.0.8 | Image cropping |
| Expo Image Picker | ~17.0.10 | Gallery access |
| Expo Linear Gradient | ~15.0.8 | UI gradients |
| AsyncStorage | ^2.2.0 | Local data persistence |
| React Native Gesture Handler | ~2.28.0 | Touch interactions |
| React Native Reanimated | ~4.1.1 | Animations |

---

## Prerequisites

Before you begin, make sure you have the following installed on your machine.

### For All Platforms

**Node.js** — Version 18 or higher
Download from: https://nodejs.org

**npm** — Comes bundled with Node.js (version 9+)

**Expo CLI** — Install globally:
```bash
npm install -g expo-cli
```

**EAS CLI** — Install globally (required for cloud builds):
```bash
npm install -g eas-cli
```

**Expo Account** — Create a free account at https://expo.dev then log in:
```bash
eas login
```

### For Android Development (optional — only for local builds)

- **Android Studio** — Download from https://developer.android.com/studio
- **Android SDK** — Install via Android Studio (API level 33 or higher)
- **Java Development Kit (JDK)** — Version 17 is recommended
- **Android Emulator or Physical Android Device** with USB debugging enabled

### For iOS Development

> iOS builds can only be run locally on a Mac. If you are on Windows or Linux, use EAS cloud builds instead — no Mac required.

- **macOS** — Required for local iOS builds
- **Xcode** — Version 15 or higher, download from the Mac App Store
- **Xcode Command Line Tools** — Run in Terminal:
  ```bash
  xcode-select --install
  ```
- **CocoaPods** — Run in Terminal:
  ```bash
  sudo gem install cocoapods
  ```
- **Apple Developer Account** — Required for device testing and App Store submission. Enrol at https://developer.apple.com

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME
```

Replace `YOUR_USERNAME` and `YOUR_REPO_NAME` with the actual GitHub username and repository name provided to you.

### 2. Install Dependencies

```bash
npm install
```

This will install all packages listed in `package.json`. It may take a few minutes on first run.

### 3. Configure Environment

#### Link Your Expo Project

The app is linked to a specific EAS project. If you are setting this up under your own Expo account, initialise EAS for your account:

```bash
eas init
```

This updates the `projectId` in `app.json` under `extra.eas.projectId` to match your own project.

#### Update Bundle Identifiers (if submitting under your own account)

Open `app.json` and update these fields:

```json
"ios": {
  "bundleIdentifier": "com.yourcompany.yourappname"
},
"android": {
  "package": "com.yourcompany.yourappname"
}
```

---

## Running the App

### Development Server

> **Important:** This app uses `@react-native-ml-kit/text-recognition` which is a native module. It **cannot** run in the standard Expo Go app. You must first install a development build on your device (see sections below), then run:

```bash
npx expo start --dev-client
```

This starts the Metro bundler. Scan the QR code from your installed development build app.

---

### Android Development Build

#### Option A — EAS Cloud Build (Recommended — works on Windows, Mac, and Linux)

Step 1: Trigger the cloud build:
```bash
eas build --platform android --profile development
```

Step 2: Wait for the build to complete. You will see a progress link in the terminal. It typically takes 5–15 minutes.

Step 3: When complete, download the `.apk` file from the link provided and install it on your Android device or emulator.

Step 4: Start the development server:
```bash
npx expo start --dev-client
```

Step 5: Open the installed app on your device and scan the QR code shown in the terminal.

#### Option B — Local Build (requires Android Studio to be installed)

```bash
npx expo run:android
```

This compiles the app and installs it directly onto a connected device or running emulator.

---

### iOS Development Build

> Requires an Apple Developer account. A free account works for personal device testing but limits distribution. A paid account ($99/year) is required for TestFlight and App Store.

#### Option A — EAS Cloud Build (works on Windows, Mac, and Linux — no Mac or Xcode required)

Step 1: Trigger the cloud build:
```bash
eas build --platform ios --profile development
```

Step 2: EAS will prompt you to log in to your Apple Developer account and will handle signing credentials automatically. Follow the prompts in the terminal.

Step 3: If using a free Apple account, you need to register your device's UDID first. See below.

Step 4: When the build completes, install it on your device using the provided link (via TestFlight or direct install).

Step 5: Start the development server:
```bash
npx expo start --dev-client
```

Step 6: Open the installed app on your iPhone and scan the QR code shown in the terminal.

#### How to Find Your iPhone UDID

You need your device UDID to register it with Apple for testing.

**On Mac with Xcode:**
1. Connect your iPhone to your Mac via USB
2. Open Xcode
3. Go to Window → Devices and Simulators
4. Select your iPhone — the UDID is shown in the device details panel
5. Register it at https://developer.apple.com under Certificates, Identifiers and Profiles → Devices → Add a Device

**On Windows (without a Mac):**
1. Install iTunes
2. Connect your iPhone via USB
3. Open iTunes, click on the device icon
4. Click on the serial number — it will switch to show the UDID
5. Copy the UDID and register it as described above

#### Option B — Local Build (Mac only, requires Xcode installed)

```bash
npx expo run:ios
```

This compiles and installs directly to a connected iPhone or launches the iOS Simulator.

**Note:** The iOS Simulator cannot access the camera. Use a physical iPhone to test the full camera scanning feature.

---

## Building for Production

Production builds are optimised and suitable for App Store and Google Play Store submission.

### Android Production Build

```bash
eas build --platform android --profile production
```

Generates a signed `.aab` (Android App Bundle) ready for Google Play Store submission.

### iOS Production Build

```bash
eas build --platform ios --profile production
```

Generates a signed `.ipa` file for App Store submission. Requires a paid Apple Developer account.

### Submit to Stores

```bash
# Submit to Apple App Store
eas submit --platform ios

# Submit to Google Play Store
eas submit --platform android
```

---

## Project Structure

```
CSS/
├── app/                            # All screens — Expo Router file-based routing
│   ├── _layout.tsx                 # Root layout with navigation stack configuration
│   ├── index.tsx                   # Welcome / Home screen
│   ├── camera.tsx                  # Camera capture screen
│   ├── crop-preview.tsx            # Image crop and preview screen
│   ├── results.tsx                 # Scan results display screen
│   ├── product-recommendation.tsx  # Product search and browse screen
│   └── product-detail.tsx          # Individual product detail screen
│
├── assets/
│   └── images/
│       └── logo.png                # App icon and splash screen image
│
├── constants/
│   └── ingredients.json            # Database of 142+ harmful ingredients
│
├── lib/
│   └── fuzzySearch.ts              # OCR text matching and ingredient search logic
│
├── productDatabase.ts              # Curated safer product recommendations database
├── types.ts                        # TypeScript type definitions
│
├── app.json                        # Expo app configuration (permissions, IDs, plugins)
├── eas.json                        # EAS Build profiles configuration
├── package.json                    # Project dependencies and npm scripts
└── tsconfig.json                   # TypeScript compiler configuration
```

---

## Key Screens and Features

### Home Screen
Entry point of the app with two primary actions:
- **Start Scanning** — Opens the camera screen
- **Product Recommendations** — Opens the product browse screen

### Camera Screen
- Full-screen live camera preview with a guide frame overlay
- Flash toggle button
- Gallery picker to import existing images
- Capture button with processing indicator
- Passes image dimensions directly to the crop screen for accurate coordinate mapping

### Crop Preview Screen
- Displays the captured or imported image as a full-screen background
- Interactive crop box with draggable corners, edges, and a centre move handle
- Semi-transparent dark overlay outside the crop area
- Rule-of-thirds grid lines inside the crop area
- Preview the cropped result before confirming
- On confirmation: crops the image, runs OCR, performs ingredient matching, and navigates to results

### Results Screen
- Summary card: total ingredients scanned, harmful count, safe count
- Risk breakdown showing counts by High / Medium / Low
- Per-ingredient result cards including:
  - The exact text detected by OCR
  - Match confidence percentage with progress bar
  - Health concern description
  - Safer alternative suggestions
  - Product types the ingredient is commonly found in
- Buttons to scan another product or return home

### Product Recommendations Screen
- Search bar with real-time filtering across name, brand, category, and description
- Trending search chips for quick access
- Recent search history saved locally via AsyncStorage
- Products grouped by category when browsing without a search query
- Safety score bar and colour-coded badge per product card

### Product Detail Screen
- Full product image header
- Safety score with animated colour-coded bar (green / amber / red)
- Benefits and concerns summary
- Complete ingredient breakdown: each ingredient has a name, purpose, safety rating, benefits, and concerns
- Recommendation card — suggests safer alternatives if the product scores below 70

---

## Database and Ingredients

### Harmful Ingredients Database

Location: `constants/ingredients.json`

Contains 142+ harmful cosmetic ingredients. Each entry follows this structure:

```json
{
  "id": "1",
  "name": "Ingredient Name",
  "productTypes": ["Shampoos", "Lotions"],
  "adverseEffects": "Description of health concerns",
  "riskLevel": "4",
  "searchVariants": ["variant one", "variant name", "abbreviation"],
  "saferAlternatives": ["Safe Option 1", "Safe Option 2"]
}
```

**Risk Level Scale:**

| Level | Label | Description |
|---|---|---|
| 4 | High | Confirmed carcinogen, hormone disruptor, or banned / restricted ingredient |
| 3 | Medium | Potential toxicity, environmental concern, or restricted in some regions |
| 2 | Low | Known allergen or irritant — use with caution |
| 1 | Haram | Forbidden source (animal-derived, intoxicants, etc.) |

### Product Recommendations Database

Location: `productDatabase.ts`

A curated database of recommended safer cosmetic products covering:
- Moisturisers (Oily Skin and Dry Skin)
- Sunscreens
- Face Cleansers (Oily, Dry, and Normal Skin)
- Body Lotions
- Body Washes
- Face Creams and Anti-Ageing

Each product includes a safety score (0–100), full ingredient list with per-ingredient safety ratings, benefits, concerns, and product images.

### How the Fuzzy Search Works

1. OCR extracts raw text from the cropped image using ML Kit
2. Text is normalised — converted to lowercase, punctuation removed
3. A sliding window generates 1 to 3-word phrases from the normalised text
4. Each phrase is compared against every ingredient's `searchVariants` list
5. Levenshtein distance similarity is calculated between each pair
6. Matches at or above 70% confidence are flagged as harmful
7. Results are sorted first by risk level (high to low) then by confidence score (high to low)
8. The original OCR text that triggered each match is preserved and displayed in the results

---

## Troubleshooting

### "This app cannot run in Expo Go"
This app uses native modules (`@react-native-ml-kit/text-recognition`) that are not available in the standard Expo Go app. You must build and install a development client. Follow the steps in [Android Development Build](#android-development-build) or [iOS Development Build](#ios-development-build).

### Build fails — "ML Kit module not found"
Run `npm install` again to ensure all dependencies are installed. Then trigger a fresh EAS build. If building locally, make sure you have run `pod install` inside the `ios/` directory.

### iOS — "No provisioning profile found"
You need a valid Apple Developer account and signing credentials. Run the following and follow the prompts:
```bash
eas credentials
```
EAS can automatically create and manage provisioning profiles for you.

### iOS — "Could not find device with UDID"
Your device is not registered in your Apple Developer account. Find your UDID (see [How to Find Your iPhone UDID](#how-to-find-your-iphone-udid)) and register it at https://developer.apple.com under Devices.

### Android — "SDK location not found"
If building locally, ensure Android Studio is installed and the `ANDROID_HOME` environment variable is set correctly. EAS cloud builds do not require this.

### App installs but camera shows a black screen
On a physical device, make sure camera permissions have been granted. Go to your device Settings → Apps → CSS → Permissions → Camera → Allow.

### Dev server starts but the app cannot connect
Make sure your phone and computer are on the same Wi-Fi network. If you are on a corporate or restricted network, use tunnel mode:
```bash
npx expo start --tunnel
```

### OCR is not detecting text
- Ensure the image is in focus and well-lit
- Adjust the crop area to include only the ingredient list text
- Try holding the phone closer to the label for higher resolution capture

### Crop area misaligned with image content
The crop screen maps screen coordinates to image pixel coordinates using cover-mode mathematics. Ensure you are navigating from `camera.tsx` with the `imageWidth` and `imageHeight` parameters — these are passed in the navigation call when a photo is taken.

---

## EAS Build Configuration

The `eas.json` file defines three build profiles:

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  }
}
```

| Profile | Use Case |
|---|---|
| `development` | Day-to-day development with hot reload and dev tools |
| `preview` | Share with internal testers via direct install link |
| `production` | App Store and Play Store submission builds |

### Useful EAS Commands

```bash
# View all your builds
eas build:list

# View logs for a specific build
eas build:view

# Check your Apple and Android credentials
eas credentials

# Submit iOS build to App Store
eas submit --platform ios

# Submit Android build to Play Store
eas submit --platform android
```

---

## Permissions Required

| Permission | Platform | Reason |
|---|---|---|
| Camera | Android and iOS | Capture photos of ingredient labels |
| Photo Library | Android and iOS | Select existing images from the gallery |

Both permissions are declared in `app.json` and will be requested at runtime on first use.

---

## Quick Reference — Most Common Commands

```bash
# Install dependencies after cloning
npm install

# Log in to your Expo account
eas login

# Start the development server (after installing a dev build)
npx expo start --dev-client

# Build Android development client (cloud)
eas build --platform android --profile development

# Build iOS development client (cloud)
eas build --platform ios --profile development

# Build Android locally
npx expo run:android

# Build iOS locally (Mac only)
npx expo run:ios

# Production build — Android
eas build --platform android --profile production

# Production build — iOS
eas build --platform ios --profile production
```

---

*Built with React Native and Expo — Powered by Gesel*