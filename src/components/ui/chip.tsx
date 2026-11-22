import React from "react";

import { Icon, type IconName } from "@/src/components/ui/icon";
import { PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type ChipTone = "default" | "ai";

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** "ai" paints the violet AI family instead of the neutral/cobalt one. */
  tone?: ChipTone;
  className?: string;
};

/**
 * Pill filter/tag. Unselected = transparent + strong hairline; selected =
 * cobalt fill with a white label (violet-soft/violet for AI). Selection is a
 * fill change, not just a tint, so it reads at a glance.
 */
export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  tone = "default",
  className,
}: ChipProps) {
  const colors = useColors();
  const ai = tone === "ai";

  const container = ai
    ? "bg-brand-accent-soft border border-brand-accent-border"
    : selected
      ? "bg-brand-primary border border-brand-primary"
      : "bg-transparent border border-border-strong";

  const labelClass = ai
    ? "text-brand-accent"
    : selected
      ? "text-on-accent"
      : "text-content-secondary";

  const iconColor = ai
    ? colors.brandAccent
    : selected
      ? colors.onAccent
      : colors.contentTertiary;

  return (
    <PressableScale
      onPress={onPress}
      disabled={onPress == null}
      haptic
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn("rounded-full px-3.5 py-2", container, className)}
    >
      <View className="flex-row items-center gap-1.5">
        {icon != null && <Icon name={icon} size={14} color={iconColor} />}
        <Text className={cn("text-sm font-bold", labelClass)}>{label}</Text>
      </View>
    </PressableScale>
  );
}
