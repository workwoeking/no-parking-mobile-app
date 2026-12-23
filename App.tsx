import React from 'react';
import { Dimensions, Platform, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import {
  initialWindowMetrics,
  Metrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';
import { AppDialogHost } from './src/components/AppDialog';

const fallbackMetrics: Metrics = {
  frame: {
    x: 0,
    y: 0,
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
  insets: {
    top: Platform.OS === 'android' ? StatusBar.currentHeight ?? 24 : 44,
    left: 0,
    right: 0,
    bottom: 0,
  },
};

function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics ?? fallbackMetrics}>
      <StatusBar barStyle="dark-content" />
      <AuthProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
        <AppDialogHost />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;
