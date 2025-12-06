/**
 * WebViewMapScreen - MapScreen zaimplementowany w WebView React Native
 * 
 * Renderuje mapę Mapbox w WebView z elementem 3D Three.js na budynku w Bydgoszczy
 */

import React, { useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

interface WebViewMapScreenProps {
  onGoBack?: () => void;
  onNavigateToProfile?: () => void;
  onOpenCamera?: () => void;
  mapboxAccessToken?: string; // Token Mapbox (wymagany)
}

const WebViewMapScreen: React.FC<WebViewMapScreenProps> = ({
  onGoBack,
  onNavigateToProfile,
  onOpenCamera,
  mapboxAccessToken = 'pk.eyJ1Ijoic3p5c3plazI1IiwiYSI6ImNtaGR6cHEzYzA4OW8yaXI0NGV5Y2hwMGIifQ.hC4QcvtEKvWM2ndchzIyDg',
}) => {
  const webViewRef = useRef<WebView>(null);
  const insets = useSafeAreaInsets();
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(true);

  // Pobierz lokalizację użytkownika
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const currentLocation = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          });
          setLocation({
            lat: currentLocation.coords.latitude,
            lng: currentLocation.coords.longitude,
          });
        }
      } catch (error) {
        console.error('Błąd pobierania lokalizacji:', error);
      }
    })();
  }, []);

  // HTML z mapą Mapbox i Three.js - wczytaj z pliku map-webview.html
  // Wstrzyknij token Mapbox
  const [htmlContent, setHtmlContent] = useState<string>('');

  useEffect(() => {
    // Wczytaj HTML z pliku map-webview.html
    const loadHtml = async () => {
      try {
        // Dla web, użyj fetch
        if (Platform.OS === 'web') {
          const response = await fetch('/map-webview.html');
          const html = await response.text();
          const htmlWithToken = html.replace(
            /const MAPBOX_TOKEN = '[^']*'/,
            `const MAPBOX_TOKEN = '${mapboxAccessToken}'`
          );
          setHtmlContent(htmlWithToken);
        } else {
          // Dla React Native, użyj wbudowanego HTML z funkcjami pinezek i nawigacji
          // W produkcji możesz użyć Asset API do wczytania pliku map-webview.html
          setHtmlContent(getEmbeddedHtml());
        }
      } catch (error) {
        console.log('Nie udało się wczytać HTML z pliku, używam wbudowanego:', error);
        setHtmlContent(getEmbeddedHtml());
      }
    };
    loadHtml();
  }, [mapboxAccessToken]);

  const getEmbeddedHtml = () => `
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Mapa z elementem 3D</title>
  <script src='https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.js'></script>
  <link href='https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.css' rel='stylesheet' />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
  <script>
    // Sprawdź czy Three.js jest załadowany
    window.addEventListener('load', function() {
      if (typeof THREE === 'undefined') {
        console.error('❌ Three.js nie został załadowany!');
      } else {
        console.log('✅ Three.js załadowany:', THREE.REVISION);
      }
      
      if (typeof THREE.GLTFLoader === 'undefined') {
        console.error('❌ GLTFLoader nie został załadowany!');
      } else {
        console.log('✅ GLTFLoader załadowany');
      }
    });
  </script>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      width: 100%;
      height: 100vh;
      overflow: hidden;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    #map {
      width: 100%;
      height: 100vh;
      position: relative;
    }
    #loading {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      z-index: 1000;
      background: rgba(255, 255, 255, 0.9);
      padding: 20px;
      border-radius: 10px;
      font-size: 16px;
      color: #333;
    }
    #toggleModelButton {
      position: absolute;
      bottom: 20px;
      right: 20px;
      z-index: 1000;
      background: #8F38FE;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 25px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(143, 56, 254, 0.4);
      transition: all 0.3s ease;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    #toggleModelButton:hover {
      background: #7A2FD9;
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(143, 56, 254, 0.5);
    }
    #toggleModelButton:active {
      transform: translateY(0);
    }
    #toggleModelButton.hidden {
      background: #666;
    }
    .mapboxgl-ctrl-top-left {
      top: ${Platform.OS === 'ios' ? 60 : 40}px;
    }
    #toggleModelButton {
      position: absolute;
      bottom: 20px;
      right: 20px;
      z-index: 1000;
      background: #8F38FE;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 25px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(143, 56, 254, 0.4);
      transition: all 0.3s ease;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    #toggleModelButton:hover {
      background: #7A2FD9;
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(143, 56, 254, 0.5);
    }
    #model3dModal {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.95);
      z-index: 10000;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    #model3dModal.visible {
      display: flex;
    }
    #model3dModalContent {
      width: 90%;
      height: 90%;
      max-width: 1200px;
      max-height: 800px;
      background: #1a1a1a;
      border-radius: 20px;
      position: relative;
      overflow: hidden;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
    }
    #model3dCanvas {
      width: 100%;
      height: 100%;
    }
    #closeModelButton {
      position: absolute;
      top: 20px;
      right: 20px;
      z-index: 10001;
      background: rgba(255, 255, 255, 0.2);
      color: white;
      border: 2px solid rgba(255, 255, 255, 0.3);
      padding: 12px 20px;
      border-radius: 25px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      backdrop-filter: blur(10px);
    }
    #closeModelButton:hover {
      background: rgba(255, 255, 255, 0.3);
      border-color: rgba(255, 255, 255, 0.5);
    }
    #modelSelector {
      position: absolute;
      top: 20px;
      left: 20px;
      z-index: 10001;
      display: flex;
      gap: 10px;
    }
    .modelButton {
      background: rgba(143, 56, 254, 0.8);
      color: white;
      border: 2px solid rgba(255, 255, 255, 0.3);
      padding: 10px 16px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      backdrop-filter: blur(10px);
    }
    .modelButton:hover {
      background: rgba(143, 56, 254, 1);
      transform: translateY(-2px);
    }
    .modelButton.active {
      background: rgba(255, 215, 0, 0.9);
      border-color: rgba(255, 215, 0, 0.5);
    }
    /* Style dla pinezek i nawigacji */
    .control-panel {
      position: absolute;
      top: 20px;
      right: 20px;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: rgba(255, 255, 255, 0.95);
      padding: 15px;
      border-radius: 15px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      min-width: 200px;
    }
    .control-button {
      background: #8F38FE;
      color: white;
      border: none;
      padding: 12px 20px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      align-items: center;
      gap: 8px;
      justify-content: center;
    }
    .control-button:hover {
      background: #7A2FD9;
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(143, 56, 254, 0.3);
    }
    .control-button.active {
      background: #00C853;
    }
    .control-button.danger {
      background: #FF5252;
    }
    .control-button.danger:hover {
      background: #FF1744;
    }
    .navigation-panel {
      position: absolute;
      bottom: 80px;
      left: 20px;
      right: 20px;
      z-index: 1000;
      background: rgba(255, 255, 255, 0.95);
      padding: 15px;
      border-radius: 15px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      display: none;
    }
    .navigation-panel.visible {
      display: block;
    }
    .navigation-info {
      margin-bottom: 10px;
      font-size: 14px;
      color: #333;
    }
    .navigation-info strong {
      color: #8F38FE;
    }
    .marker-popup {
      background: white;
      padding: 10px;
      border-radius: 8px;
      font-size: 12px;
      max-width: 200px;
    }
    .marker-popup button {
      margin-top: 5px;
      padding: 5px 10px;
      background: #FF5252;
      color: white;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      font-size: 11px;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <div id="loading">Ładowanie mapy...</div>
  
  <!-- Panel kontrolny -->
  <div class="control-panel">
    <button id="addMarkerButton" class="control-button">📍 Dodaj Pinezke</button>
    <button id="startNavigationButton" class="control-button" style="display: none;">🚶 Rozpocznij Nawigację</button>
    <button id="clearMarkersButton" class="control-button danger">🗑️ Usuń Wszystkie</button>
    <button id="clearRouteButton" class="control-button danger" style="display: none;">❌ Usuń Trasę</button>
  </div>
  
  <!-- Panel nawigacji -->
  <div id="navigationPanel" class="navigation-panel">
    <div class="navigation-info">
      <strong>Nawigacja aktywna</strong>
    </div>
    <div id="navigationDetails" class="navigation-info"></div>
    <button id="stopNavigationButton" class="control-button danger" style="width: 100%;">⏹️ Zatrzymaj Nawigację</button>
  </div>
  
  <button id="toggleModelButton">🎯 Pokaż Model 3D</button>
  
  <!-- Modal z modelem 3D -->
  <div id="model3dModal">
    <div id="model3dModalContent">
      <div id="modelSelector">
        <button class="modelButton active" data-model="model3d">Budynek GLB</button>
        <button class="modelButton" data-model="building">Model 3D</button>
        <button class="modelButton" data-model="car">Samochód</button>
        <button class="modelButton" data-model="simple">Prosty Model</button>
      </div>
      <button id="closeModelButton">✕ Zamknij</button>
      <canvas id="model3dCanvas"></canvas>
    </div>
  </div>

  <script>
    // Współrzędne ul. Grodzkiej w Bydgoszczy
    const GRODZKA_STREET = [18.0076, 53.1235];
    
    // Centrum mapy - ul. Grodzka
    const BYDGOSZCZ_CENTER = GRODZKA_STREET;
    
    // Współrzędne budynku na ul. Grodzkiej (możesz dostosować)
    const BUILDING_COORDS = GRODZKA_STREET;
    
    // Inicjalizacja Mapbox
    mapboxgl.accessToken = '${mapboxAccessToken}';
    
    const map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: BYDGOSZCZ_CENTER,
      zoom: 16,
      pitch: 65, // Nachylenie kamery dla lepszego widoku 3D
      bearing: -17.6
    });

    let threeJSElement = null;
    let modelVisible = false;
    let modelContainer = null;

    // ========== PINEZKI I NAWIGACJA ==========
    let markers = [];
    let routeLayer = null;
    let isAddingMarker = false;
    let navigationActive = false;
    let currentRoute = null;
    let userLocationMarker = null;
    let userLocation = null;

    // Elementy UI
    const addMarkerButton = document.getElementById('addMarkerButton');
    const startNavigationButton = document.getElementById('startNavigationButton');
    const clearMarkersButton = document.getElementById('clearMarkersButton');
    const clearRouteButton = document.getElementById('clearRouteButton');
    const navigationPanel = document.getElementById('navigationPanel');
    const navigationDetails = document.getElementById('navigationDetails');
    const stopNavigationButton = document.getElementById('stopNavigationButton');

    // Tryb dodawania pinezki
    addMarkerButton.addEventListener('click', function() {
      isAddingMarker = !isAddingMarker;
      if (isAddingMarker) {
        this.classList.add('active');
        this.textContent = '✅ Kliknij na mapę';
        map.getCanvas().style.cursor = 'crosshair';
      } else {
        this.classList.remove('active');
        this.textContent = '📍 Dodaj Pinezke';
        map.getCanvas().style.cursor = '';
      }
    });

    // Dodaj pinezkę po kliknięciu na mapę
    map.on('click', function(e) {
      if (isAddingMarker) {
        addMarker(e.lngLat);
        isAddingMarker = false;
        addMarkerButton.classList.remove('active');
        addMarkerButton.textContent = '📍 Dodaj Pinezke';
        map.getCanvas().style.cursor = '';
        updateNavigationButton();
      }
    });

    // Funkcja dodawania pinezki
    function addMarker(lngLat, id = null) {
      const markerId = id || 'marker-' + Date.now();
      
      // Utwórz element pinezki
      const el = document.createElement('div');
      el.className = 'custom-marker';
      el.style.width = '30px';
      el.style.height = '30px';
      el.style.borderRadius = '50%';
      el.style.backgroundColor = '#8F38FE';
      el.style.border = '3px solid white';
      el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
      el.style.cursor = 'pointer';
      el.innerHTML = '📍';
      el.style.fontSize = '20px';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';

      // Dodaj marker na mapę
      const marker = new mapboxgl.Marker({
        element: el,
        draggable: true
      })
        .setLngLat([lngLat.lng, lngLat.lat])
        .addTo(map);

      // Popup z informacjami
      const popup = new mapboxgl.Popup({ offset: 25 })
        .setHTML(\`
          <div class="marker-popup">
            <strong>Pinezka \${markers.length + 1}</strong><br>
            <small>\${lngLat.lat.toFixed(6)}, \${lngLat.lng.toFixed(6)}</small>
            <button onclick="removeMarker('\${markerId}')">Usuń</button>
          </div>
        \`);
      
      marker.setPopup(popup);
      marker.togglePopup();

      // Zapisz marker
      markers.push({
        id: markerId,
        marker: marker,
        lngLat: lngLat
      });

      // Aktualizuj przycisk nawigacji
      updateNavigationButton();

      // Obsługa przeciągania
      marker.on('dragend', function() {
        const newLngLat = marker.getLngLat();
        const markerData = markers.find(m => m.id === markerId);
        if (markerData) {
          markerData.lngLat = newLngLat;
        }
        if (navigationActive && currentRoute) {
          recalculateRoute();
        }
      });

      sendMessage({
        type: 'markerAdded',
        id: markerId,
        lat: lngLat.lat,
        lng: lngLat.lng
      });
    }

    // Funkcja usuwania pinezki
    window.removeMarker = function(markerId) {
      const index = markers.findIndex(m => m.id === markerId);
      if (index !== -1) {
        markers[index].marker.remove();
        markers.splice(index, 1);
        updateNavigationButton();
        
        sendMessage({
          type: 'markerRemoved',
          id: markerId
        });
      }
    };

    // Usuń wszystkie pinezki
    clearMarkersButton.addEventListener('click', function() {
      markers.forEach(m => m.marker.remove());
      markers = [];
      updateNavigationButton();
      sendMessage({ type: 'allMarkersCleared' });
    });

    // Aktualizuj przycisk nawigacji
    function updateNavigationButton() {
      if (markers.length >= 2) {
        startNavigationButton.style.display = 'block';
      } else {
        startNavigationButton.style.display = 'none';
        if (navigationActive) {
          stopNavigation();
        }
      }
    }

    // Rozpocznij nawigację
    startNavigationButton.addEventListener('click', function() {
      if (markers.length >= 2) {
        startNavigation();
      }
    });

    // Zatrzymaj nawigację
    stopNavigationButton.addEventListener('click', function() {
      stopNavigation();
    });

    // Usuń trasę
    clearRouteButton.addEventListener('click', function() {
      clearRoute();
    });

    // Funkcja rozpoczynania nawigacji
    function startNavigation() {
      if (markers.length < 2) {
        alert('Potrzebujesz co najmniej 2 pinezki do nawigacji!');
        return;
      }

      navigationActive = true;
      navigationPanel.classList.add('visible');
      startNavigationButton.style.display = 'none';
      clearRouteButton.style.display = 'block';

      // Użyj pierwszej pinezki jako start, ostatniej jako cel
      const start = markers[0].lngLat;
      const end = markers[markers.length - 1].lngLat;

      calculateRoute(start, end);
      
      sendMessage({
        type: 'navigationStarted',
        start: { lat: start.lat, lng: start.lng },
        end: { lat: end.lat, lng: end.lng }
      });
    }

    // Funkcja zatrzymywania nawigacji
    function stopNavigation() {
      navigationActive = false;
      navigationPanel.classList.remove('visible');
      clearRoute();
      startNavigationButton.style.display = markers.length >= 2 ? 'block' : 'none';
      clearRouteButton.style.display = 'none';
      
      sendMessage({ type: 'navigationStopped' });
    }

    // Funkcja obliczania trasy
    function calculateRoute(start, end) {
      const url = \`https://api.mapbox.com/directions/v5/mapbox/walking/\${start.lng},\${start.lat};\${end.lng},\${end.lat}?geometries=geojson&access_token=\${mapboxgl.accessToken}\`;
      
      fetch(url)
        .then(response => response.json())
        .then(data => {
          if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const routeGeometry = route.geometry;
            
            // Usuń poprzednią trasę
            clearRoute();
            
            // Dodaj trasę na mapę
            if (map.getSource('route')) {
              map.getSource('route').setData({
                type: 'Feature',
                geometry: routeGeometry
              });
            } else {
              map.addLayer({
                id: 'route',
                type: 'line',
                source: {
                  type: 'geojson',
                  data: {
                    type: 'Feature',
                    geometry: routeGeometry
                  }
                },
                layout: {
                  'line-join': 'round',
                  'line-cap': 'round'
                },
                paint: {
                  'line-color': '#8F38FE',
                  'line-width': 5,
                  'line-opacity': 0.8
                }
              });
            }

            // Zapisz trasę
            currentRoute = {
              geometry: routeGeometry,
              distance: route.distance,
              duration: route.duration
            };

            // Aktualizuj informacje o nawigacji
            const distanceKm = (route.distance / 1000).toFixed(2);
            const durationMin = Math.round(route.duration / 60);
            navigationDetails.innerHTML = \`
              <div><strong>Dystans:</strong> \${distanceKm} km</div>
              <div><strong>Czas:</strong> ~\${durationMin} min</div>
            \`;

            // Dopasuj mapę do trasy
            const coordinates = routeGeometry.coordinates;
            const bounds = coordinates.reduce((bounds, coord) => {
              return bounds.extend(coord);
            }, new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]));

            map.fitBounds(bounds, {
              padding: 50,
              duration: 1000
            });

            sendMessage({
              type: 'routeCalculated',
              distance: route.distance,
              duration: route.duration
            });
          } else {
            alert('Nie udało się obliczyć trasy. Spróbuj ponownie.');
            console.error('Błąd routingu:', data);
          }
        })
        .catch(error => {
          console.error('Błąd pobierania trasy:', error);
          alert('Błąd połączenia z serwerem nawigacji.');
        });
    }

    // Funkcja przeliczania trasy
    function recalculateRoute() {
      if (navigationActive && markers.length >= 2) {
        const start = markers[0].lngLat;
        const end = markers[markers.length - 1].lngLat;
        calculateRoute(start, end);
      }
    }

    // Funkcja usuwania trasy
    function clearRoute() {
      if (map.getLayer('route')) {
        map.removeLayer('route');
      }
      if (map.getSource('route')) {
        map.removeSource('route');
      }
      currentRoute = null;
      navigationDetails.innerHTML = '';
    }

    // Pobierz lokalizację użytkownika (jeśli dostępna)
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        function(position) {
          userLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          
          // Dodaj marker lokalizacji użytkownika
          const el = document.createElement('div');
          el.className = 'user-location-marker';
          el.style.width = '20px';
          el.style.height = '20px';
          el.style.borderRadius = '50%';
          el.style.backgroundColor = '#00C853';
          el.style.border = '3px solid white';
          el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
          
          userLocationMarker = new mapboxgl.Marker({
            element: el
          })
            .setLngLat([userLocation.lng, userLocation.lat])
            .addTo(map);

          // Opcjonalnie: śledź lokalizację
          navigator.geolocation.watchPosition(
            function(position) {
              userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
              };
              if (userLocationMarker) {
                userLocationMarker.setLngLat([userLocation.lng, userLocation.lat]);
              }
            },
            function(error) {
              console.error('Błąd śledzenia lokalizacji:', error);
            }
          );
        },
        function(error) {
          console.log('Brak dostępu do lokalizacji:', error);
        }
      );
    }
    // ========== KONIEC PINEZEK I NAWIGACJI ==========

    // Przycisk do przełączania widoczności modelu
    const toggleButton = document.getElementById('toggleModelButton');
    toggleButton.addEventListener('click', function() {
      modelVisible = !modelVisible;
      if (modelContainer) {
        modelContainer.style.display = modelVisible ? 'block' : 'none';
        toggleButton.textContent = modelVisible ? '🙈 Ukryj Model 3D' : '🎯 Pokaż Model 3D';
        toggleButton.classList.toggle('hidden', !modelVisible);
      } else {
        // Jeśli model jeszcze nie został utworzony, utwórz go
        if (!modelVisible) {
          addThreeJSElement();
          modelVisible = true;
          toggleButton.textContent = '🙈 Ukryj Model 3D';
          toggleButton.classList.remove('hidden');
        }
      }
    });

    // Ukryj loading po załadowaniu mapy
    map.on('load', () => {
      document.getElementById('loading').style.display = 'none';
      
      // Dodaj warstwę 3D budynków
      map.addLayer({
        'id': '3d-buildings',
        'source': 'composite',
        'source-layer': 'building',
        'filter': ['==', 'extrude', 'true'],
        'type': 'fill-extrusion',
        'minzoom': 15,
        'paint': {
          'fill-extrusion-color': '#aaa',
          'fill-extrusion-height': [
            'interpolate',
            ['linear'],
            ['zoom'],
            15, 0,
            15.05, ['get', 'height']
          ],
          'fill-extrusion-base': [
            'interpolate',
            ['linear'],
            ['zoom'],
            15, 0,
            15.05, ['get', 'min_height']
          ],
          'fill-extrusion-opacity': 0.6
        }
      });

      // Nie dodawaj automatycznie - użytkownik kliknie przycisk
      // addThreeJSElement();
    });

    // Funkcja dodająca model 3D GLB z pliku
    function addThreeJSElement() {
      // Jeśli model już istnieje, nie tworz ponownie
      if (modelContainer) {
        modelContainer.style.display = 'block';
        return;
      }
      
      // Konwertuj współrzędne geograficzne na piksele
      const point = map.project(BUILDING_COORDS);
      
      // Utwórz kontener dla elementu 3D
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.width = '400px';
      container.style.height = '400px';
      container.style.left = (point.x - 200) + 'px';
      container.style.top = (point.y - 400) + 'px'; // Wyżej nad budynkiem
      container.style.pointerEvents = 'none';
      container.style.zIndex = '1000';
      container.style.display = modelVisible ? 'block' : 'none';
      document.body.appendChild(container);
      modelContainer = container;

      // Utwórz canvas dla Three.js
      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 400;
      container.appendChild(canvas);

      // Inicjalizacja Three.js
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
      const renderer = new THREE.WebGLRenderer({ 
        canvas: canvas,
        alpha: true,
        antialias: true
      });
      renderer.setSize(400, 400);
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      // Dodaj światło
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
      scene.add(ambientLight);
      
      const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
      directionalLight.position.set(5, 10, 5);
      directionalLight.castShadow = true;
      scene.add(directionalLight);
      
      const pointLight = new THREE.PointLight(0x8F38FE, 1.5, 100);
      pointLight.position.set(0, 5, 0);
      scene.add(pointLight);

      // Najpierw pokaż fallback sześcian, aby użytkownik widział coś
      const fallbackGeometry = new THREE.BoxGeometry(2, 2, 2);
      const fallbackMaterial = new THREE.MeshPhongMaterial({
        color: 0x8F38FE,
        emissive: 0x4A1A7A,
        transparent: true,
        opacity: 0.9
      });
      const fallbackCube = new THREE.Mesh(fallbackGeometry, fallbackMaterial);
      scene.add(fallbackCube);
      
      // Dodaj obręcz wokół sześcianu
      const ringGeometry = new THREE.TorusGeometry(1.5, 0.1, 16, 100);
      const ringMaterial = new THREE.MeshPhongMaterial({
        color: 0xFFD700,
        emissive: 0xFFA500
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = Math.PI / 2;
      scene.add(ring);

      // Załaduj model GLB
      const loader = new THREE.GLTFLoader();
      let gltfModel = null;
      
      // Ścieżka do pliku GLB - próbuj różnych ścieżek
      const modelPaths = [
        '/843ac7de-b2f2-43f8-ba91-860b01ea351c (1).glb',
        '/public/843ac7de-b2f2-43f8-ba91-860b01ea351c (1).glb',
        './843ac7de-b2f2-43f8-ba91-860b01ea351c (1).glb',
        'file:///android_asset/843ac7de-b2f2-43f8-ba91-860b01ea351c (1).glb'
      ];
      
      let modelLoaded = false;
      
      // Spróbuj załadować model z różnych ścieżek
      function tryLoadModel(pathIndex) {
        if (pathIndex >= modelPaths.length) {
          console.log('Nie udało się załadować modelu GLB z żadnej ścieżki. Używam fallback sześcianu.');
          return;
        }
        
        const modelPath = modelPaths[pathIndex];
        console.log('Próba ładowania modelu z:', modelPath);
        
        loader.load(
          modelPath,
          function (gltf) {
            modelLoaded = true;
            gltfModel = gltf.scene;
            
            // Usuń fallback sześcian
            scene.remove(fallbackCube);
            scene.remove(ring);
            
            // Dostosuj skalę modelu
            gltfModel.scale.set(1, 1, 1);
            
            // Wyśrodkuj model
            const box = new THREE.Box3().setFromObject(gltfModel);
            const center = box.getCenter(new THREE.Vector3());
            gltfModel.position.sub(center);
            
            // Dodaj model do sceny
            scene.add(gltfModel);
            
            // Włącz cienie dla modelu
            gltfModel.traverse(function (child) {
              if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
              }
            });
            
            console.log('✅ Model GLB załadowany pomyślnie z:', modelPath);
            
            // Pozycja kamery - dostosuj do modelu
            camera.position.z = 5;
            camera.position.y = 3;
            camera.lookAt(0, 0, 0);
          },
          function (xhr) {
            if (xhr.total > 0) {
              const percent = (xhr.loaded / xhr.total) * 100;
              console.log('Ładowanie modelu: ' + percent.toFixed(2) + '%');
            }
          },
          function (error) {
            console.warn('Błąd ładowania modelu GLB z:', modelPath, error);
            // Spróbuj następnej ścieżki
            tryLoadModel(pathIndex + 1);
          }
        );
      }
      
      // Rozpocznij ładowanie
      tryLoadModel(0);
      

      // Animacja - upewnij się, że jest wywoływana
      let rotation = 0;
      let animationId = null;
      
      function animate() {
        if (!container || !container.parentNode) {
          // Kontener został usunięty, zatrzymaj animację
          if (animationId) {
            cancelAnimationFrame(animationId);
          }
          return;
        }
        
        animationId = requestAnimationFrame(animate);
        
        rotation += 0.01;
        
        // Obróć model jeśli został załadowany
        if (gltfModel) {
          gltfModel.rotation.y = rotation;
        } else {
          // Obróć fallback sześcian i obręcz
          if (fallbackCube) {
            fallbackCube.rotation.x = rotation;
            fallbackCube.rotation.y = rotation * 0.7;
          }
          if (ring) {
            ring.rotation.z = rotation * 0.5;
          }
        }
        
        // Pulsowanie światła
        if (pointLight) {
          pointLight.intensity = 0.8 + Math.sin(rotation * 2) * 0.3;
        }
        
        // Renderuj tylko jeśli kontener jest widoczny
        if (container.style.display !== 'none') {
          renderer.render(scene, camera);
        }
      }
      
      // Rozpocznij animację
      animate();
      console.log('✅ Animacja rozpoczęta');

      // Aktualizuj pozycję elementu przy poruszaniu mapą
      function updatePosition() {
        const newPoint = map.project(BUILDING_COORDS);
        container.style.left = (newPoint.x - 200) + 'px';
        container.style.top = (newPoint.y - 400) + 'px';
      }

      map.on('move', updatePosition);
      map.on('zoom', updatePosition);
      map.on('pitch', updatePosition);
      map.on('rotate', updatePosition);

      threeJSElement = container;
      modelContainer = container;
    }

    // Funkcja do komunikacji z React Native
    function sendMessage(message) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      } else {
        // Fallback dla testowania w przeglądarce
        console.log('Message to RN:', message);
      }
    }

    // Nasłuchuj wiadomości z React Native (dla WebView React Native)
    // WebView React Native automatycznie wstrzykuje window.ReactNativeWebView
    // Wiadomości przychodzą przez window.addEventListener('message')
    window.addEventListener('message', (event) => {
      try {
        let data;
        if (typeof event.data === 'string') {
          data = JSON.parse(event.data);
        } else if (event.data && typeof event.data === 'object') {
          data = event.data;
        } else {
          return;
        }
        
        if (data.type === 'setLocation') {
          map.flyTo({
            center: [data.lng, data.lat],
            zoom: 16,
            duration: 1000
          });
        }
      } catch (e) {
        console.error('Błąd parsowania wiadomości:', e);
      }
    });

    // Wyślij wiadomość o załadowaniu
    map.on('load', () => {
      setTimeout(() => {
        sendMessage({
          type: 'mapLoaded',
          center: map.getCenter(),
          zoom: map.getZoom()
        });
      }, 500);
    });

    // Wyślij informacje o kliknięciu na mapie
    map.on('click', (e) => {
      sendMessage({
        type: 'mapClick',
        lng: e.lngLat.lng,
        lat: e.lngLat.lat
      });
    });
  </script>
</body>
</html>
  `;

  // Obsługa wiadomości z WebView
  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      switch (data.type) {
        case 'mapLoaded':
          setLoading(false);
          console.log('Mapa załadowana:', data);
          break;
        case 'mapClick':
          console.log('Kliknięto na mapie:', data.lat, data.lng);
          // Możesz tutaj dodać logikę obsługi kliknięcia
          break;
        default:
          console.log('Wiadomość z WebView:', data);
      }
    } catch (error) {
      console.error('Błąd parsowania wiadomości z WebView:', error);
    }
  };

  // Wyślij lokalizację do WebView po załadowaniu
  useEffect(() => {
    if (!loading && location && webViewRef.current) {
      const message = JSON.stringify({
        type: 'setLocation',
        lat: location.lat,
        lng: location.lng,
      });
      webViewRef.current.postMessage(message);
    }
  }, [loading, location]);

  // Funkcja do wysyłania wiadomości do WebView
  const sendMessageToWebView = (message: any) => {
    if (webViewRef.current) {
      webViewRef.current.postMessage(JSON.stringify(message));
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8F38FE" />
        </View>
      )}
      {htmlContent ? (
        <WebView
          ref={webViewRef}
          source={{ html: htmlContent }}
          style={styles.webview}
          onMessage={handleMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          scalesPageToFit={true}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['*']}
          mixedContentMode="always"
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
    zIndex: 1000,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 20,
    borderRadius: 10,
  },
});

export default WebViewMapScreen;

