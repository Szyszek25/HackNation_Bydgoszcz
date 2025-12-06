# MapScreen w WebView z elementem 3D Three.js

Implementacja MapScreen w WebView React Native z elementem 3D Three.js nałożonym na budynek w Bydgoszczy.

## Funkcjonalności

- ✅ Mapa Mapbox renderowana w WebView
- ✅ Element 3D Three.js (obracający się sześcian z obręczami) na budynku w Bydgoszczy
- ✅ Warstwa 3D budynków na mapie
- ✅ Komunikacja dwukierunkowa między WebView a React Native
- ✅ Automatyczne śledzenie lokalizacji użytkownika
- ✅ Animowany element 3D z cząsteczkami i światłem

## Instalacja

```bash
npm install
# lub
yarn install
```

## Wymagania

- React Native 0.72+
- Token Mapbox (uzyskaj na https://account.mapbox.com/)
- Uprawnienia do lokalizacji (expo-location)

## Użycie

```tsx
import WebViewMapScreen from './WebViewMapScreen';

function App() {
  return (
    <WebViewMapScreen
      mapboxAccessToken="YOUR_MAPBOX_TOKEN"
      onGoBack={() => console.log('Wróć')}
      onNavigateToProfile={() => console.log('Profil')}
      onOpenCamera={() => console.log('Kamera')}
    />
  );
}
```

## Konfiguracja

### Token Mapbox

1. Zarejestruj się na https://account.mapbox.com/
2. Skopiuj swój publiczny token
3. Przekaż go jako prop `mapboxAccessToken`

### Współrzędne budynku

Domyślnie element 3D jest umieszczony na współrzędnych:
- **Bydgoszcz**: `[18.0084, 53.1235]`

Możesz zmienić współrzędne w pliku `WebViewMapScreen.tsx` w zmiennej `BUILDING_COORDS`.

## Element 3D

Element 3D składa się z:
- **Głównego sześcianu** - obracający się, fioletowy z efektem świecenia
- **Złotej obręczy** - zewnętrzna, obracająca się
- **Wewnętrznej obręczy** - mniejsza, obracająca się w przeciwnym kierunku
- **Cząsteczek** - 20 punktów świetlnych wokół elementu
- **Światła punktowego** - pulsujące światło fioletowe

Element automatycznie śledzi pozycję budynku przy poruszaniu mapą.

## Komunikacja WebView ↔ React Native

### Z WebView do React Native:
- `mapLoaded` - mapa została załadowana
- `mapClick` - użytkownik kliknął na mapie

### Z React Native do WebView:
- `setLocation` - ustaw nową lokalizację na mapie

## Struktura projektu

```
.
├── WebViewMapScreen.tsx    # Główny komponent
├── package.json            # Zależności
└── README.md               # Dokumentacja
```

## Uwagi

- Element 3D jest renderowany jako overlay na mapie
- Pozycja elementu jest aktualizowana przy każdym ruchu mapy
- Element jest widoczny tylko na odpowiednim poziomie zoom (15+)
- Wymagane jest połączenie internetowe do ładowania Mapbox i Three.js

## Rozwiązywanie problemów

### Mapa się nie ładuje
- Sprawdź czy token Mapbox jest poprawny
- Sprawdź połączenie internetowe

### Element 3D nie jest widoczny
- Zwiększ zoom mapy (minimum 15)
- Sprawdź czy współrzędne budynku są poprawne

### Błędy lokalizacji
- Sprawdź uprawnienia do lokalizacji w ustawieniach aplikacji
- Upewnij się, że GPS jest włączony


