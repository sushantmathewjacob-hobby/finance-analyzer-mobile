import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, TouchableOpacity, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { FinanceProvider, useFinance } from './src/context/FinanceContext';
import { UserProvider, useUser } from './src/context/UserContext';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { Dashboard } from './src/components/Dashboard/Dashboard';
import { FileUpload } from './src/components/FileUpload/FileUpload';
import { SettingsModal } from './src/components/Settings/SettingsModal';
import { FeedbackModal } from './src/components/Feedback/FeedbackModal';
import { useAppTheme, AppTheme } from './src/styles/theme';
import * as LocalAuthentication from 'expo-local-authentication';

import { LinearGradient } from 'expo-linear-gradient';

export function TopBar({ onOpenSettings, onOpenFeedback, darkMode }: { onOpenSettings: () => void, onOpenFeedback: () => void, darkMode: 'automatic' | 'on' }) {
  const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
  const styles = getStyles(theme);

  return (
    <View style={styles.header}>
      <TouchableOpacity style={styles.iconButton} onPress={onOpenSettings}>
        <Feather name="settings" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      <Text style={styles.title}>Leger</Text>

      <TouchableOpacity style={styles.iconButton} onPress={onOpenFeedback}>
        <Feather name="message-square" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

function AppContent() {
  const { isAppReady, requireFaceId, darkMode } = useFinance();
  const { userProfile, isUserLoaded } = useUser();
  const theme = useAppTheme(darkMode === 'on' ? 'dark' : undefined);
  const styles = getStyles(theme);

  const [isSettingsVisible, setIsSettingsVisible] = React.useState(false);
  const [isFeedbackVisible, setIsFeedbackVisible] = React.useState(false);

  const [isUnlocked, setIsUnlocked] = React.useState(false);
  const [isAuthenticating, setIsAuthenticating] = React.useState(false);

  React.useEffect(() => {
    if (requireFaceId && !isUnlocked && !isAuthenticating && isAppReady) {
      setIsAuthenticating(true);
      LocalAuthentication.authenticateAsync({ promptMessage: "Log in to Leger" })
        .then(result => {
          if (result.success) setIsUnlocked(true);
          setIsAuthenticating(false);
        })
        .catch(() => setIsAuthenticating(false));
    }
  }, [requireFaceId, isUnlocked, isAuthenticating, isAppReady]);

  // Show loading until both app data and user profile are loaded
  if (!isAppReady || !isUserLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Initializing Leger...</Text>
      </View>
    );
  }

  // Gate: show registration if no profile
  if (!userProfile) {
    return <RegisterScreen />;
  }

  if (requireFaceId && !isUnlocked) {
    return (
      <View style={styles.loadingContainer}>
        <Feather name="lock" size={64} color={theme.colors.textSecondary} style={{ marginBottom: 20 }} />
        <Text style={styles.loadingText}>Leger is Locked</Text>
        <TouchableOpacity
          style={{ marginTop: 24, padding: 16, backgroundColor: theme.colors.surfaceHover, borderRadius: 12 }}
          onPress={() => {
            LocalAuthentication.authenticateAsync({ promptMessage: "Log in to Leger" }).then(res => {
              if (res.success) setIsUnlocked(true);
            });
          }}
        >
          <Text style={{ color: theme.colors.textPrimary }}>Unlock with Face ID</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.appContainer}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#02341D', '#07824B', theme.colors.background, theme.colors.background]}
        locations={[0, 0.15, 0.4, 1]} // Dark green top, blending to light green, fading out at 40% height
        style={StyleSheet.absoluteFillObject}
      />
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <TopBar
          onOpenSettings={() => setIsSettingsVisible(true)}
          onOpenFeedback={() => setIsFeedbackVisible(true)}
          darkMode={darkMode}
        />
        <FileUpload />
        <Dashboard />

        <SettingsModal visible={isSettingsVisible} onClose={() => setIsSettingsVisible(false)} />
        <FeedbackModal visible={isFeedbackVisible} onClose={() => setIsFeedbackVisible(false)} />
      </SafeAreaView>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <UserProvider>
        <FinanceProvider>
          <AppContent />
        </FinanceProvider>
      </UserProvider>
    </SafeAreaProvider>
  );
}

const getStyles = (theme: AppTheme) => StyleSheet.create({
  appContainer: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    backgroundColor: 'transparent',
  },
  iconButton: {
    padding: theme.spacing.xs,
  },
  title: {
    ...theme.typography.title1,
    fontFamily: 'Helvetica',
    fontWeight: '800', // bolder like Copilot
    fontSize: 28,
    letterSpacing: -0.5,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...theme.typography.headline,
    color: theme.colors.textSecondary,
  }
});


