import React from "react";

import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
} from "@/components/ui/actionsheet";
import { Icon, type IconName } from "@/src/components/ui/icon";
import { DisplayText } from "@/src/components/ui/typography";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";

/**
 * Bottom sheet: canvas-colored, 28px top corners, a title in Unbounded and a
 * list of SheetRow children. Wraps the gluestack Actionsheet so every sheet
 * in the app shares one shape.
 */
export function Sheet({
  isOpen,
  onClose,
  title,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  const colors = useColors();
  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent
        // gluestack's tva doesn't reliably let className beat its base radius
        style={{
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingHorizontal: 20,
          backgroundColor: colors.brandDark,
        }}
      >
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>
        {title != null && (
          <View className="w-full pb-2 pt-2">
            <DisplayText size={20}>{title}</DisplayText>
          </View>
        )}
        <View className="w-full pb-3">{children}</View>
      </ActionsheetContent>
    </Actionsheet>
  );
}

/**
 * One tappable line in a Sheet: icon tile, bold title, optional one-line
 * hint, chevron. `primary` fills the tile cobalt (use on the single action
 * the sheet most wants taken); `destructive` colors the title and icon red.
 * Rows after the first are divided by a hairline.
 */
export function SheetRow({
  icon,
  title,
  hint,
  primary = false,
  destructive = false,
  divider = true,
  onPress,
}: {
  icon: IconName;
  title: string;
  hint?: string;
  primary?: boolean;
  destructive?: boolean;
  /** Draw the hairline above this row (false for the first row). */
  divider?: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const iconColor = primary
    ? colors.onAccent
    : destructive
      ? colors.error
      : colors.contentPrimary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-center gap-4 py-3.5"
      style={divider ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
    >
      <View
        className="h-12 w-12 items-center justify-center rounded-2xl"
        style={{ backgroundColor: primary ? colors.brandPrimary : colors.surfaceElevated }}
      >
        <Icon name={icon} size={22} color={iconColor} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text
          className="text-base font-bold"
          style={{ color: destructive ? colors.error : colors.contentPrimary }}
        >
          {title}
        </Text>
        {hint != null && (
          <Text className="text-sm text-content-tertiary" numberOfLines={1}>
            {hint}
          </Text>
        )}
      </View>
      <Icon name="chevron-right" size={18} color={colors.contentMuted} />
    </Pressable>
  );
}
