import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChevronWatermark } from "@/src/components/ui/chevrons";
import { useColors } from "@/src/theme/colors";
import { View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type FieldProps = {
  children: React.ReactNode;
  className?: string;
  /** Pad the top by the safe-area inset (false when something above already covers it, like Home's nav strip). */
  underStatusBar?: boolean;
  /** Draw the tone-on-tone chevron mark bleeding off the bottom-right. */
  watermark?: boolean;
  /** Bottom corner radius; 0 for a field that continues into the next one. */
  radius?: number;
};

/**
 * The cobalt field — a full-bleed block of Zyron Blue. This is the app's one
 * loud color moment per screen (Home's next session, the active workout, the
 * sign-in screen). Text on it is white (`text-on-accent`), secondary text
 * `text-on-field-dim`. Everything else on a screen stays neutral so this
 * block lands.
 */
export function Field({
  children,
  className,
  underStatusBar = true,
  watermark = true,
  radius = 28,
}: FieldProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      className={cn("overflow-hidden px-5 pb-6", className)}
      style={{
        backgroundColor: colors.brandPrimary,
        borderBottomLeftRadius: radius,
        borderBottomRightRadius: radius,
        paddingTop: (underStatusBar ? insets.top : 0) + 14,
      }}
    >
      {watermark && <ChevronWatermark color={colors.fieldDeep} />}
      {children}
    </View>
  );
}
