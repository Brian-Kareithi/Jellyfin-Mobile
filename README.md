# JellyfinMobile

A custom, more-stylish React Native (Expo) client for Jellyfin.

## Features

- Connect to any Jellyfin server (HTTP/HTTPS, IP or hostname, VPN-friendly), with live connection verification and a saved list of known servers to switch between
- User authentication with session persistence, plus Quick Connect to approve sign-ins from other devices
- Home screen with a featured hero carousel, a reorderable library shelf, Continue Watching, Next Up, and Recently Added broken out by TV Shows, Movies, Music, and all libraries
- Full video playback (expo-video) with resume position, progress reporting back to the server, and automatic playback of a downloaded file instead of streaming when one is available
- Download episodes and movies for offline playback; manage downloads (progress, cancel, delete) from the Downloads tab
- Cast to other Jellyfin-connected devices via the server's remote session control
- Search across movies, shows, and episodes
- Admin dashboard (visible to admin accounts only): server info, active sessions, user count
- Settings: server/user info, library reordering, sign out

## Usage

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `a` for Android / `i` for iOS.

## Tech

React Native, Expo SDK 58, expo-router, expo-video, expo-file-system, zustand, FlashList, @expo-google-fonts/manrope.
