package com.sodisapp;

import android.os.SystemClock;
import android.view.Gravity;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.events.RCTEventEmitter;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.ResultPoint;
import com.journeyapps.barcodescanner.BarcodeCallback;
import com.journeyapps.barcodescanner.BarcodeResult;
import com.journeyapps.barcodescanner.BarcodeView;
import com.journeyapps.barcodescanner.DefaultDecoderFactory;

import java.util.Arrays;
import java.util.Collection;
import java.util.List;

public class ZxingCameraView extends FrameLayout {

    private final ThemedReactContext reactContext;
    private final BarcodeView barcodeView;

    private String lastText = "";
    private long lastScanTime = 0L;
    private boolean started = false;

    public ZxingCameraView(@NonNull ThemedReactContext context) {
        super(context);
        this.reactContext = context;

        setBackgroundColor(0xFF000000);

        barcodeView = new BarcodeView(context);

        LayoutParams params = new LayoutParams(
                LayoutParams.MATCH_PARENT,
                LayoutParams.MATCH_PARENT,
                Gravity.CENTER
        );

        barcodeView.setLayoutParams(params);

        Collection<BarcodeFormat> formats = Arrays.asList(
                BarcodeFormat.CODE_128,
                BarcodeFormat.CODE_39,
                BarcodeFormat.EAN_13,
                BarcodeFormat.EAN_8,
                BarcodeFormat.QR_CODE
        );

        barcodeView.setDecoderFactory(new DefaultDecoderFactory(formats));

        addView(barcodeView);

        barcodeView.decodeContinuous(new BarcodeCallback() {
            @Override
            public void barcodeResult(BarcodeResult result) {
                if (result == null || result.getText() == null) {
                    return;
                }

                String text = result.getText().trim();

                if (text.length() == 0) {
                    return;
                }

                long now = SystemClock.elapsedRealtime();

                if (text.equals(lastText) && now - lastScanTime < 500) {
                    return;
                }

                lastText = text;
                lastScanTime = now;

                sendBarcodeEvent(text);
            }

            @Override
            public void possibleResultPoints(List<ResultPoint> resultPoints) {
            }
        });

        postDelayed(new Runnable() {
            @Override
            public void run() {
                startCamera();
            }
        }, 300);
    }

    private void startCamera() {
        if (started) {
            return;
        }

        started = true;

        try {
            barcodeView.resume();
        } catch (Exception e) {
            sendErrorEvent(e.getMessage());
        }
    }

    public void onHostResume() {
        startCamera();
    }

    public void onHostPause() {
        try {
            barcodeView.pause();
        } catch (Exception ignored) {
        }

        started = false;
    }

    public void onHostDestroy() {
        try {
            barcodeView.pause();
        } catch (Exception ignored) {
        }

        started = false;
    }

    public void setTorch(boolean enabled) {
        // BarcodeView는 Torch를 직접 지원하지 않음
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