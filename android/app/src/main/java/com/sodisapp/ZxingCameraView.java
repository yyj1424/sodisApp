package com.sodisapp;

import android.os.SystemClock;
import android.view.Gravity;
import android.widget.FrameLayout;
import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.LifecycleEventListener;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.events.RCTEventEmitter;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.ResultPoint;
import com.journeyapps.barcodescanner.BarcodeCallback;
import com.journeyapps.barcodescanner.BarcodeResult;
import com.journeyapps.barcodescanner.BarcodeView;
import com.journeyapps.barcodescanner.DecoratedBarcodeView; // 🔥 추가: UI 가이드가 포함된 뷰
import com.journeyapps.barcodescanner.DefaultDecoderFactory;

import java.util.Arrays;
import java.util.Collection;
import java.util.List;

public class ZxingCameraView extends FrameLayout implements LifecycleEventListener {

    private final ThemedReactContext reactContext;
    private final DecoratedBarcodeView decoratedBarcodeView; // 🔥 변경
    private final BarcodeView barcodeView; // 실제 스캔 제어용 내부 뷰

    private String lastText = "";
    private long lastScanTime = 0L;
    private boolean started = false;

    public ZxingCameraView(@NonNull ThemedReactContext context) {
        super(context);
        this.reactContext = context;
        this.reactContext.addLifecycleEventListener(this);

        setBackgroundColor(0xFF000000);

        // 🔥 1. UI 가이드라인이 포함된 DecoratedBarcodeView 생성
        decoratedBarcodeView = new DecoratedBarcodeView(context);

        LayoutParams params = new LayoutParams(
                LayoutParams.MATCH_PARENT,
                LayoutParams.MATCH_PARENT,
                Gravity.CENTER
        );
        decoratedBarcodeView.setLayoutParams(params);

        // 🔥 2. 내부 실제 카메라 인식을 담당하는 BarcodeView 추출
        barcodeView = decoratedBarcodeView.getBarcodeView();

        Collection<BarcodeFormat> formats = Arrays.asList(
                BarcodeFormat.CODE_128,
                BarcodeFormat.CODE_39,
                BarcodeFormat.EAN_13,
                BarcodeFormat.EAN_8,
                BarcodeFormat.QR_CODE
        );
        barcodeView.setDecoderFactory(new DefaultDecoderFactory(formats));

        // 🔥 3. 레이아웃에 가이드 뷰 추가
        addView(decoratedBarcodeView);

        // 바코드 인식 콜백 등록
        barcodeView.decodeContinuous(new BarcodeCallback() {
            @Override
            public void barcodeResult(BarcodeResult result) {
                if (result == null || result.getText() == null) return;

                String text = result.getText().trim();
                if (text.length() == 0) return;

                long now = SystemClock.elapsedRealtime();
                if (text.equals(lastText) && now - lastScanTime < 1500) {
                    return;
                }

                lastText = text;
                lastScanTime = now;
                sendBarcodeEvent(text);
            }

            @Override
            public void possibleResultPoints(List<ResultPoint> resultPoints) {}
        });

        postDelayed(new Runnable() {
            @Override
            public void run() {
                startCamera();
            }
        }, 500);
    }

    private void startCamera() {
        if (started) return;
        started = true;
        try {
            // 🔥 이제 스캔 가이드 뷰를 resume 시킵니다.
            decoratedBarcodeView.resume();
        } catch (Exception e) {
            sendErrorEvent(e.getMessage());
        }
    }

    @Override
    public void onHostResume() {
        startCamera();
    }

    @Override
    public void onHostPause() {
        try {
            decoratedBarcodeView.pause(); // 🔥 변경
        } catch (Exception ignored) {}
        started = false;
    }

    @Override
    public void onHostDestroy() {
        try {
            decoratedBarcodeView.pause(); // 🔥 변경
        } catch (Exception ignored) {}
        started = false;
        reactContext.removeLifecycleEventListener(this);
    }

    private void sendBarcodeEvent(String value) {
        WritableMap event = Arguments.createMap();
        event.putString("value", value);
        reactContext
                .getJSModule(RCTEventEmitter.class)
                .receiveEvent(getId(), "onScanned", event);
    }

    private void sendErrorEvent(String message) {
        WritableMap event = Arguments.createMap();
        event.putString("message", message == null ? "Camera error" : message);
        reactContext
                .getJSModule(RCTEventEmitter.class)
                .receiveEvent(getId(), "onError", event);
    }
}