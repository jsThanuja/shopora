import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { CatalogScreen } from './src/screens/CatalogScreen';
import { GreenHouseLoginScreen, type AuthUser } from './src/screens/GreenHouseLoginScreen';
import { GreenHouseRegisterScreen } from './src/screens/GreenHouseRegisterScreen';
import { VerifyEmailScreen } from './src/screens/VerifyEmailScreen';

type Screen = 'login' | 'register' | 'verify-email' | 'catalog';

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [verificationEmail, setVerificationEmail] = useState('');

  function handleAuthenticated(_token: string, authenticatedUser: AuthUser) {
    setUser(authenticatedUser);
    setScreen('catalog');
  }

  function handleLogout() {
    setUser(null);
    setScreen('login');
  }

  if (screen === 'register') {
    return (
      <GreenHouseRegisterScreen
        onLogin={() => setScreen('login')}
        onVerificationRequired={(email) => {
          setVerificationEmail(email);
          setScreen('verify-email');
        }}
      />
    );
  }

  if (screen === 'verify-email') {
    return <VerifyEmailScreen email={verificationEmail} onLogin={() => setScreen('login')} />;
  }

  if (screen === 'catalog' && user) {
    return <CatalogScreen userName={user.fullName} onLogout={handleLogout} />;
  }

  return (
    <GreenHouseLoginScreen
      onRegister={() => setScreen('register')}
      onVerifyEmail={(email) => {
        setVerificationEmail(email);
        setScreen('verify-email');
      }}
      onAuthenticated={handleAuthenticated}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
