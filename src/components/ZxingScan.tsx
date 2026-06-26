import React from 'react';
import {
  requireNativeComponent,
  ViewStyle,
  NativeSyntheticEvent,
} from 'react-native';

interface ScanEvent {
  value: string;
}

interface NativeProps {
  style?: ViewStyle;
  torch?: boolean;
  onScanned?: (
    event: NativeSyntheticEvent<ScanEvent>,
  ) => void;
}

interface Props {
  style?: ViewStyle;
  torch?: boolean;
  onScanned?: (barcode: string) => void;
}

const NativeScanner =
  requireNativeComponent<NativeProps>('ZxingCameraView');

export default function ZxingScan(props: Props) {
  return (
    <NativeScanner
      style={props.style}
      torch={props.torch ?? false}
      onScanned={(event) => {
        props.onScanned?.(event.nativeEvent.value);
      }}
    />
  );
}