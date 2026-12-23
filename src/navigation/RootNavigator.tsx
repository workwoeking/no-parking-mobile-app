import React, { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme/theme';
import { AppIcon } from '../components/AppIcon';
import { LiquidGlassTabBar } from '../components/LiquidGlassTabBar';
import AuthScreen from '../screens/AuthScreen';
import SplashScreen from '../screens/SplashScreen';
import BlockedScreen from '../screens/BlockedScreen';
import {
  checkAppLicense,
  checkInternetConnection,
  LicenseCheckResult,
} from '../services/licenseService';
import { supabase } from '../config/supabase';
import DashboardScreen from '../screens/DashboardScreen';
import VehiclesScreen from '../screens/VehiclesScreen';
import QrScannerScreen from '../screens/QrScannerScreen';
import VehicleFormScreen from '../screens/VehicleFormScreen';
import VehicleQrScreen from '../screens/VehicleQrScreen';
import VehicleDetailsScreen from '../screens/VehicleDetailsScreen';
import { MainTabParamList, RootStackParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={props => <LiquidGlassTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: '700', color: colors.text },
        headerShadowVisible: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Dashboard',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="dashboard" size={size - 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Vehicles"
        component={VehiclesScreen}
        options={{
          title: 'Vehicles',
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="car" size={size - 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Scanner"
        component={QrScannerScreen}
        options={{
          title: 'Scan QR',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="scan" size={size - 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Register"
        component={VehicleFormScreen}
        options={{
          title: 'Register',
          headerTitle: 'Register Vehicle',
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="plus" size={size - 2} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { session, loading, signOut } = useAuth();
  const [showSplash, setShowSplash] = useState(true);
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [license, setLicense] = useState<LicenseCheckResult | null>(null);
  const [checkingGate, setCheckingGate] = useState(false);

  const verifyAccess = useCallback(
    async (silent = false) => {
      if (!silent) {
        setCheckingGate(true);
      }
      try {
        const online = await checkInternetConnection();
        setIsOnline(online);
        if (!online) {
          return;
        }
        if (session) {
          const result = await checkAppLicense();
          setLicense(result);
        } else {
          setLicense(null);
        }
      } finally {
        if (!silent) {
          setCheckingGate(false);
        }
      }
    },
    [session],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 1600);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loading) {
      verifyAccess(false);
    }
  }, [loading, session, verifyAccess]);

  // Real-time license listener + foreground & 10s automatic re-verification
  useEffect(() => {
    const appStateSub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        verifyAccess(true);
      }
    });

    const interval = setInterval(() => {
      verifyAccess(true);
    }, 10000);

    let channel: ReturnType<typeof supabase.channel> | null = null;
    if (session) {
      channel = supabase
        .channel('app-licenses-live')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'app_licenses' },
          () => {
            verifyAccess(true);
          },
        )
        .subscribe();
    }

    return () => {
      appStateSub.remove();
      clearInterval(interval);
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [session, verifyAccess]);

  if (showSplash || loading || isOnline === null) {
    return <SplashScreen />;
  }

  if (!isOnline) {
    return (
      <BlockedScreen
        mode="offline"
        checking={checkingGate}
        onRetry={() => verifyAccess(false)}
      />
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  if (!license) {
    return <SplashScreen />;
  }

  if (!license.valid) {
    return (
      <BlockedScreen
        mode="license"
        license={license}
        checking={checkingGate}
        onRetry={() => verifyAccess(false)}
        onSignOut={async () => {
          await signOut();
        }}
      />
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: '700', color: colors.text },
        headerTintColor: colors.primary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={MainTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="VehicleForm"
        component={VehicleFormScreen}
        options={({ route }) => ({
          title: route.params?.vehicle ? 'Edit Vehicle' : 'Register Vehicle',
        })}
      />
      <Stack.Screen
        name="VehicleQr"
        component={VehicleQrScreen}
        options={{ title: 'Vehicle QR Code' }}
      />
      <Stack.Screen
        name="VehicleDetails"
        component={VehicleDetailsScreen}
        options={{ title: 'Vehicle Details' }}
      />
    </Stack.Navigator>
  );
}
