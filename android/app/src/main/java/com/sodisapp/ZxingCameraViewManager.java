package com.sodisapp;

import androidx.annotation.NonNull;

import com.facebook.react.common.MapBuilder;
import com.facebook.react.uimanager.SimpleViewManager;
import com.facebook.react.uimanager.ThemedReactContext;

import java.util.Map;

public class ZxingCameraViewManager extends SimpleViewManager<ZxingCameraView> {

    public static final String REACT_CLASS = "ZxingCameraView";

    @NonNull
    @Override
    public String getName() {
        return REACT_CLASS;
    }

    @NonNull
    @Override
    protected ZxingCameraView createViewInstance(
            @NonNull ThemedReactContext reactContext) {

        return new ZxingCameraView(reactContext);
    }

    @Override
    public Map<String, Object> getExportedCustomDirectEventTypeConstants() {

        Map<String, Object> map = new java.util.HashMap<>();
        Map<String, String> registration = new java.util.HashMap<>();

        registration.put("registrationName", "onScanned");
        map.put("onScanned", registration);

        return map;
    }
}