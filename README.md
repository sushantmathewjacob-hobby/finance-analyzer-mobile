# Finance Analyzer Mobile (iOS/Android)

The dedicated React Native (Expo) client for the Smart Spend Analyzer ecosystem, designed from the ground up to flawlessly emulate the Apple Card native iOS interface.

## 🌟 Key Native Features

*   **Pixel-Perfect Apple Design System**: Overrides standard Material/Cupertino styles to inject dark-mode Linear Gradients, raw #34C759 branding, and rounded continuous UI layers.
*   **Gestural Navigation Engine**: The main Dashboard uses a highly optimized `ScrollView` native binding mapping physical touch gestures 1:1 to horizontal pagination. You can literally drag pages identically to iOS system patterns.
*   **Secure Biometrics**: Deeply integrates `expo-local-authentication` to wrap the app in FaceID / TouchID biometric firewalls before deciphering local caches.
*   **Safe Area Injection**: Uses raw `useSafeAreaInsets` to dynamically measure iPhone Dynamic Island overlays, eliminating standard hardware-race conditions inside modal popups.
*   **Unified Context API**: Perfectly duplicates the parent React web application's generic Context architecture, natively reading the `pm2` Node API server parsing output.

## 🚀 Quick Start (Expo & PM2 tunneling)

1.  **Clone the repository**:
    ```bash
    git clone <repository-url>
    cd finance-analyzer-mobile
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    # Wait for the expo lockfile to build
    ```

3.  **Ensure Node API is active**:
    This mobile application requires the `finance-analyzer` web application's Node API to run continuously on port `3001`!
    You must boot the `pm2 start server.js` backend from the main web repo first!

4.  **Start the Mobile Metro Bundler**:
    If developing over a remote server (e.g. Raspberry Pi headless), use the explicit tunnel flag:
    ```bash
    npx expo start --tunnel -c --port 8082
    ```
    
    *Need it running relentlessly in the background?*
    ```bash
    pm2 start "npx expo start --tunnel --port 8082" --name finance-mobile
    ```

5.  **Test on Device**:
    Download **Expo Go** on your iPhone or Android.
    Open your Camera app and scan the QR code printed by the PM2 logs.

## 🛠️ Tech Stack

*   **Framework**: Expo (React Native)
*   **Gestures**: `react-native-safe-area-context` / `react-native-gesture-handler` (in progress)
*   **Networking**: Native `fetch` APIs bridging to an Ngrok tunnel.
*   **Storage**: `expo-file-system` and contextualized state arrays.
*   **Icons**: `@expo/vector-icons` (Feather/Ionicons wrapper for SVG crispness).

## 📝 License

MIT
