import React from 'react';
import { registerRootComponent } from 'expo';
import * as SplashScreen from 'expo-splash-screen';
import { View } from 'react-native';
import App from './App';

function Root() {
  return (
    <View style={{ flex: 1 }} onLayout={SplashScreen.hide}>
      <App />
    </View>
  );
}

registerRootComponent(Root);
