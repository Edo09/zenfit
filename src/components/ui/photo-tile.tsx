import { Image } from "expo-image";
import React, { useId } from "react";
import { StyleSheet, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { useColors } from "@/src/theme/colors";
import { View } from "@/src/tw";

type PhotoTileProps = {
  source: ImageSourcePropType;
  height: number;
  radius?: number;
  /** Where the dark scrim is strongest, behind the text. */
  scrim?: "left" | "bottom";
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

/**
 * The app's one photo treatment. The gym photography is shot under teal neon,
 * which fights the cobalt brand, so every photo is multiplied with Zyron Blue
 * (blacks stay black, neon turns cobalt) and then lies under a dark scrim so
 * text on top stays readable. Use it for anything that shows a routine photo
 * and the photography reads as part of the brand instead of stock.
 */
export function PhotoTile({
  source,
  height,
  radius = 20,
  scrim = "left",
  style,
  children,
}: PhotoTileProps) {
  const colors = useColors();
  // useId() emits colons (":r0:"), which are illegal inside url(#…)
  const gradId = `scrim-${useId().replace(/:/g, "")}`;
  const horizontal = scrim === "left";

  return (
    <View
      style={[
        { height, borderRadius: radius, overflow: "hidden", backgroundColor: colors.heroFrom },
        style,
      ]}
    >
      <Image
        source={source}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        transition={200}
        accessibilityIgnoresInvertColors
      />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.brandPrimary, mixBlendMode: "multiply" },
        ]}
      />
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient
            id={gradId}
            x1="0"
            y1="0"
            x2={horizontal ? "1" : "0"}
            y2={horizontal ? "0" : "1"}
          >
            <Stop offset={horizontal ? "0" : "0.25"} stopColor="#000" stopOpacity={horizontal ? 0.82 : 0} />
            <Stop offset={horizontal ? "0.75" : "1"} stopColor="#000" stopOpacity={horizontal ? 0.05 : 0.88} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>
      {children}
    </View>
  );
}
