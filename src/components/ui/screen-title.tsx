import React from "react";
import { DisplayText } from "@/src/components/ui/typography";
import { Text, View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type ScreenTitleProps = {
  title: string;
  subtitle?: string;
  /** Trailing control (a small button). Vertically centered on the title. */
  right?: React.ReactNode;
  /** Add the 20px screen gutter (for screens whose own container has none). */
  padded?: boolean;
  className?: string;
};

/**
 * The header of a tab screen: a large Unbounded title on the bare canvas —
 * no panel, no eyebrow, no icon. It sits directly under the top navigation
 * strip, so it is for the four section roots. The hierarchy comes from
 * the type alone; screens put their first piece of content straight under it.
 */
export function ScreenTitle({ title, subtitle, right, padded = false, className }: ScreenTitleProps) {
  return (
    <View
      className={cn("flex-row items-end justify-between gap-3 pb-4", padded && "px-5", className)}
      style={{ paddingTop: 14 }}
    >
      <View className="flex-1 gap-1">
        <DisplayText size={38} weight="bold" numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </DisplayText>
        {subtitle != null && (
          <Text className="text-base text-content-tertiary" numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {right != null && <View className="pb-1">{right}</View>}
    </View>
  );
}
