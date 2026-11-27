import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { CatalogScreen } from './src/screens/CatalogScreen';
import { GreenHouseLoginScreen, type AuthUser } from './src/screens/GreenHouseLoginScreen';
import { GreenHouseRegisterScreen } from './src/screens/GreenHouseRegisterScreen';

type Screen = 'login' | 'register' | 'catalog';

export default function App() {
  const [screen, setScreen] = useState<Screen>('login');
  const [user, setUser] = useState<AuthUser | null>(null);

  function handleAuthenticated(_token: string, authenticatedUser: AuthUser) {
    setUser(authenticatedUser);
    setScreen('catalog');
  }

  function handleLogout() {
    setUser(null);
    setScreen('login');
  }

  if (screen === 'register') {
    return <GreenHouseRegisterScreen onLogin={() => setScreen('login')} />;
  }

  if (screen === 'catalog' && user) {
    return <CatalogScreen userName={user.fullName} onLogout={handleLogout} />;
  }

  return <GreenHouseLoginScreen onRegister={() => setScreen('register')} onAuthenticated={handleAuthenticated} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
