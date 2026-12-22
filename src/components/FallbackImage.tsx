import React, { useState } from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle, ImageStyle } from 'react-native';
import { Image, ImageContentFit } from 'expo-image';
import { colors, fonts } from '../theme';

interface Props {
  uri?: string | null;
  label?: string;
  style?: StyleProp<ImageStyle>;
  contentFit?: ImageContentFit;
  transition?: number;
}

/**
 * Wraps expo-image with a flat-color placeholder for when there's no image tag
 * at all, or the server 404s/errors on the request (missing artwork, bad transcode, etc).
 */
export default function FallbackImage({ uri, label, style, contentFit = 'cover', transition }: Props) {
  const [failed, setFailed] = useState(false);

  if (!uri || failed) {
    return (
      <View style={[style as StyleProp<ViewStyle>, styles.placeholder]}>
        <Text style={styles.placeholderText}>{(label || '?').trim()[0]?.toUpperCase() || '?'}</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      contentFit={contentFit}
      transition={transition}
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: colors.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: colors.textFaint,
    fontFamily: fonts.extraBold,
    fontSize: 20,
  },
});
