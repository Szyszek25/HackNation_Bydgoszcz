/**
 * Przykład użycia WebViewMapScreen
 */

import React from 'react';
import { SafeAreaView, StyleSheet, StatusBar } from 'react-native';
import WebViewMapScreen from './WebViewMapScreen';

// Token Mapbox
const MAPBOX_TOKEN = 'pk.eyJ1Ijoic3p5c3plazI1IiwiYSI6ImNtaGR6cHEzYzA4OW8yaXI0NGV5Y2hwMGIifQ.hC4QcvtEKvWM2ndchzIyDg';

function App() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <WebViewMapScreen
        mapboxAccessToken={MAPBOX_TOKEN}
        onGoBack={() => {
          console.log('Wróć');
        }}
        onNavigateToProfile={() => {
          console.log('Przejdź do profilu');
        }}
        onOpenCamera={() => {
          console.log('Otwórz kamerę');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
  },
});

export default App;

