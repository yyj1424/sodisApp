// ZxingScan.tsx
import React from 'react';
import {
  requireNativeComponent,
  ViewStyle,
  NativeSyntheticEvent,
  StyleSheet,
} from 'react-native';

interface ScanEvent {
  value: string;
}

interface NativeProps {
  style?: ViewStyle;
  torch?: boolean;
  onScanned?: (event: NativeSyntheticEvent<ScanEvent>) => void;
}

interface Props {
  style?: ViewStyle;
  torch?: boolean;
  onScanned?: (barcode: string) => void;
}

const NativeScanner = requireNativeComponent<NativeProps>('ZxingCameraView');

export default function ZxingScan(props: Props) {
  return (
    <NativeScanner
      // 🔥 스타일이 안 넘어오면 화면을 꽉 채우도록 기본값 부여
      style={props.style ?? styles.defaultStyle}
      torch={props.torch ?? false}
      onScanned={(event) => {
        props.onScanned?.(event.nativeEvent.value);
      }}
    />
  );
}

const styles = StyleSheet.create({
  defaultStyle: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});