import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  BackHandler,
  ToastAndroid,
  Modal,
  View,
  TouchableOpacity,
  Text,
  Platform,
  Alert,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { WebViewMessageEvent, WebViewNavigation } from 'react-native-webview';
import BarcodeScan from './src/components/ZxingScan';
//import BarcodeScan from './src/components/BarcodeScan';
import Geolocation from 'react-native-geolocation-service';
import { PermissionsAndroid } from 'react-native';

const SERVER_BASE_URL = 'http://192.168.211.230:8080';
const INDEX_URL = `${SERVER_BASE_URL}/hyapp/index`;
const HOME_URL = `${SERVER_BASE_URL}/hyapp/main`;
const LOCATION_API_URL = `${SERVER_BASE_URL}/api/hyapp/location`;

function App(): React.JSX.Element {
  const webviewRef = useRef<WebView>(null);

  const [canGoBack, setCanGoBack] = useState(false);
  const [barcodeScannerVisible, setBarcodeScannerVisible] = useState(false);

  // 🔥 WebView 리마운트용 (히스토리 초기화)
  const [webViewKey, setWebViewKey] = useState(0);
  const [currentUrl, setCurrentUrl] = useState(INDEX_URL);

  // 안드로이드 뒤로 2번 종료용
  const exitTimer = useRef<number | null>(null);

  /** 📌 WebView → RN 메시지 */
  const handleWebMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'requestBarcodeScan') {
        setBarcodeScannerVisible(true);
      }
    } catch (e) {
      console.log('메시지 파싱 오류:', e);
    }
  };

  /** 📌 바코드 스캔 완료 */
  const handleBarcodeScanned = (barcodeValue: string) => {
    webviewRef.current?.postMessage(
      JSON.stringify({ type: 'barcode', value: barcodeValue }),
    );
    setBarcodeScannerVisible(false);
  };

  /** 🏠 홈 이동 + 히스토리 전체 삭제 */
  const goHomeAndClearHistory = useCallback(() => {
    setCanGoBack(false);
    setCurrentUrl(HOME_URL);
    setWebViewKey(k => k + 1); // 🔥 히스토리 초기화
  }, []);

  /** 📌 Android 물리 뒤로 버튼 */
  const handleBackPress = useCallback(() => {
    // 1) 스캔 모달 닫기
    if (barcodeScannerVisible) {
      setBarcodeScannerVisible(false);
      return true;
    }

    // 2) WebView 뒤로가기
    if (canGoBack && webviewRef.current) {
      webviewRef.current.goBack();
      return true;
    }

    // 3) 메인 화면 → 2번 눌러 종료
    if (Platform.OS !== 'android') return false;

    if (exitTimer.current) {
      BackHandler.exitApp();
      return true;
    }

    ToastAndroid.show('한 번 더 누르면 앱이 종료됩니다.', ToastAndroid.SHORT);
    exitTimer.current = setTimeout(() => {
      exitTimer.current = null;
    }, 2000) as unknown as number;

    return true;
  }, [barcodeScannerVisible, canGoBack]);

  useEffect(() => {


    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress,
    );
    return () => sub.remove();
  }, [handleBackPress]);

  // 위치정보 5분 주기 수집
  useEffect(() => {

    const getCurrentLocation = async () => {

      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );

      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        return;
      }



      Geolocation.getCurrentPosition(
        position => {

          const { latitude, longitude } = position.coords;

          console.log('현재위치', latitude, longitude);

          webviewRef.current?.postMessage(
            JSON.stringify({
              type: 'location',
              latitude,
              longitude,
            }),
          );

        },
        error => {
          console.log(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        },
      );
    };

    // 앱 시작 시 1회
    getCurrentLocation();

    // 5분마다
    const timer = setInterval(() => {
      getCurrentLocation();
    }, 300000);

    return () => clearInterval(timer);

  }, []);

  const requestLocationPermission = async () => {
    if (Platform.OS !== 'android') return true;

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );

    return granted === PermissionsAndroid.RESULTS.GRANTED;
  };

  const getCurrentLocation = async () => {
    const hasPermission = await requestLocationPermission();

    if (!hasPermission) {
      console.log('위치 권한 없음');
      return;
    }

    Geolocation.getCurrentPosition(
      async position => {
        const { latitude, longitude } = position.coords;

        console.log('현재 위치:', latitude, longitude);

        // WebView로 위치 전달
        webviewRef.current?.postMessage(
          JSON.stringify({
            type: 'location',
            latitude,
            longitude,
          }),
        );

        // 서버 전송
        try {
          const response = await fetch(
            LOCATION_API_URL,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                latitude,
                longitude,
                gpsDt: new Date().toISOString(),
              }),
            },
          );

          const result = await response.json();

          console.log('GPS 저장 결과:', result);

        } catch (e) {
          console.log('GPS 저장 실패:', e);
        }
      },

      error => {
        console.log('위치 조회 오류:', error);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      },
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 🌐 WebView */}
      <WebView
        key={webViewKey}
        ref={webviewRef}
        source={{ uri: currentUrl }}
        style={{ flex: 1 }}
        onNavigationStateChange={(nav: WebViewNavigation) =>
          setCanGoBack(!!nav.canGoBack)
        }
        onMessage={handleWebMessage}
        javaScriptEnabled
        domStorageEnabled
      />

      {/* 🏠 좌측 상단 홈 버튼 */}
      <TouchableOpacity
        style={styles.homeButton}
        activeOpacity={0.85}
        onPress={goHomeAndClearHistory}>
        <Text style={styles.homeText}>⌂ 홈</Text>
      </TouchableOpacity>

      {/* 📷 바코드 스캔 */}
      <Modal
        visible={barcodeScannerVisible}
        animationType="slide"
        onRequestClose={() => {
          Alert.alert(
            '스캔 취소',
            '스캔을 취소하시겠습니까?',
            [
              { text: '아니오', style: 'cancel' },
              {
                text: '예',
                style: 'destructive',
                onPress: () => setBarcodeScannerVisible(false),
              },
            ],
            { cancelable: true },
          );
        }}>
        <BarcodeScan
          onScanned={handleBarcodeScanned}
          onClose={() => setBarcodeScannerVisible(false)}
        />
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },

  /** ✅ 좌측 상단 작은 홈 버튼 */
  homeButton: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 10,
    elevation: 5,

    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',

    // iOS shadow
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  homeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default App;
