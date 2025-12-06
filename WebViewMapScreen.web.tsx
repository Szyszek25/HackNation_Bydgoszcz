/**
 * WebViewMapScreen - Wersja webowa (dla przeglądarki)
 * 
 * Renderuje mapę Mapbox bezpośrednio w przeglądarce z elementem 3D Three.js
 */

import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';

interface WebViewMapScreenProps {
  onGoBack?: () => void;
  onNavigateToProfile?: () => void;
  onOpenCamera?: () => void;
  mapboxAccessToken?: string;
}

const WebViewMapScreen: React.FC<WebViewMapScreenProps> = ({
  mapboxAccessToken = 'pk.eyJ1Ijoic3p5c3plazI1IiwiYSI6ImNtaGR6cHEzYzA4OW8yaXI0NGV5Y2hwMGIifQ.hC4QcvtEKvWM2ndchzIyDg',
}) => {
  const [loading, setLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Dla web, renderuj HTML bezpośrednio w div
    if (containerRef.current) {
      // Wczytaj HTML z WebViewMapScreen.tsx (użyj tego samego HTML)
      // Lub użyj fetch do załadowania pliku HTML
      fetch('/map-webview.html')
        .then(res => res.text())
        .then(html => {
          // Wstrzyknij token
          const htmlWithToken = html.replace(
            /const MAPBOX_TOKEN = '[^']*'/,
            `const MAPBOX_TOKEN = '${mapboxAccessToken}'`
          );
          
          // Utwórz blob URL
          const blob = new Blob([htmlWithToken], { type: 'text/html' });
          const url = URL.createObjectURL(blob);
          
          if (iframeRef.current) {
            iframeRef.current.src = url;
            iframeRef.current.onload = () => {
              setLoading(false);
            };
          }
        })
        .catch(() => {
          // Fallback - użyj wbudowanego HTML
          const htmlContent = getDefaultHtml();
          const blob = new Blob([htmlContent], { type: 'text/html' });
          const url = URL.createObjectURL(blob);
          
          if (iframeRef.current) {
            iframeRef.current.src = url;
            iframeRef.current.onload = () => {
              setLoading(false);
            };
          }
        });
    }
  }, [mapboxAccessToken]);

  // Funkcja zwracająca domyślny HTML (z WebViewMapScreen.tsx)
  const getDefaultHtml = () => {
    return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mapa z elementem 3D</title>
  <script src='https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.js'></script>
  <link href='https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.css' rel='stylesheet' />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { width: 100%; height: 100vh; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    #map { width: 100%; height: 100vh; position: relative; }
    #loading { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 1000; background: rgba(255, 255, 255, 0.9); padding: 20px; border-radius: 10px; font-size: 16px; color: #333; }
  </style>
</head>
<body>
  <div id="map"></div>
  <div id="loading">Ładowanie mapy...</div>
  <script>
    const MAPBOX_TOKEN = '${mapboxAccessToken}';
    const GRODZKA_STREET = [18.0076, 53.1235];
    const BYDGOSZCZ_CENTER = GRODZKA_STREET;
    const BUILDING_COORDS = GRODZKA_STREET;
    
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: BYDGOSZCZ_CENTER,
      zoom: 16,
      pitch: 65,
      bearing: -17.6
    });

    map.on('load', () => {
      document.getElementById('loading').style.display = 'none';
      map.addLayer({
        'id': '3d-buildings',
        'source': 'composite',
        'source-layer': 'building',
        'filter': ['==', 'extrude', 'true'],
        'type': 'fill-extrusion',
        'minzoom': 15,
        'paint': {
          'fill-extrusion-color': '#aaa',
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.05, ['get', 'height']],
          'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 15, 0, 15.05, ['get', 'min_height']],
          'fill-extrusion-opacity': 0.6
        }
      });
      addThreeJSElement();
    });

    function addThreeJSElement() {
      const point = map.project(BUILDING_COORDS);
      const container = document.createElement('div');
      container.style.cssText = 'position: absolute; width: 400px; height: 400px; left: ' + (point.x - 200) + 'px; top: ' + (point.y - 400) + 'px; pointer-events: none; z-index: 1000;';
      document.body.appendChild(container);

      const canvas = document.createElement('canvas');
      canvas.width = 400;
      canvas.height = 400;
      container.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
      const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
      renderer.setSize(400, 400);
      renderer.setClearColor(0x000000, 0);

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
      scene.add(ambientLight);
      const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
      directionalLight.position.set(5, 10, 5);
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
      
      const loader = new THREE.GLTFLoader();
      let gltfModel = null;
      const modelPaths = [
        '/843ac7de-b2f2-43f8-ba91-860b01ea351c (1).glb',
        './843ac7de-b2f2-43f8-ba91-860b01ea351c (1).glb',
        '../843ac7de-b2f2-43f8-ba91-860b01ea351c (1).glb',
        '843ac7de-b2f2-43f8-ba91-860b01ea351c (1).glb'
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

      let rotation = 0;
      function animate() {
        requestAnimationFrame(animate);
        rotation += 0.01;
        if (gltfModel) {
          gltfModel.rotation.y = rotation;
        } else {
          // Obróć fallback sześcian i obręcz
          fallbackCube.rotation.x = rotation;
          fallbackCube.rotation.y = rotation * 0.7;
          ring.rotation.z = rotation * 0.5;
        }
        pointLight.intensity = 0.8 + Math.sin(rotation * 2) * 0.3;
        renderer.render(scene, camera);
      }
      animate();

      function updatePosition() {
        const newPoint = map.project(BUILDING_COORDS);
        container.style.left = (newPoint.x - 200) + 'px';
        container.style.top = (newPoint.y - 400) + 'px';
      }
      map.on('move', updatePosition);
      map.on('zoom', updatePosition);
      map.on('pitch', updatePosition);
      map.on('rotate', updatePosition);
    }
  </script>
</body>
</html>`;
  };

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8F38FE" />
        </View>
      )}
      <div ref={containerRef} style={{ width: '100%', height: '100%', position: 'relative' }}>
        <iframe
          ref={iframeRef}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            position: 'absolute',
            top: 0,
            left: 0,
          }}
          allow="geolocation"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
        />
      </div>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
    position: 'relative',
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

