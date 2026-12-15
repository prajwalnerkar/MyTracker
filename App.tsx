import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';

import { useAuthStore } from './src/store/authStore';
import AuthScreen from './src/screens/AuthScreen';
import BottomTabNavigator from './src/components/BottomTabNavigator';
import ProfileScreen from './src/screens/ProfileScreen';

export type RootStackParamList = {
  MainTabs: undefined;
  Profile: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
export default function App() {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const syncUserFromFirebase = useAuthStore(
    state => state.syncUserFromFirebase,
  );
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const authInstance = getAuth();
    const unsubscribe = onAuthStateChanged(authInstance, async firebaseUser => {
      try {
        await syncUserFromFirebase(firebaseUser);
      } catch (error) {
        console.error('Failed to sync user session:', error);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [syncUserFromFirebase]);

  const renderRoot = () => {
    if (!authReady) {
      return (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      );
    }

    if (!isAuthenticated) {
      return <AuthScreen />;
    }

    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
          <Stack.Screen name="Profile" component={ProfileScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {renderRoot()}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
});
