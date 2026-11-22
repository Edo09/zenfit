import React from "react";

import { View } from "@/src/tw";
import { cn } from "@/src/utils/cn";

type SectionProps = {
  children: React.ReactNode;
  className?: string;
  /** Drop the hairline above (the first section under a screen title). */
  first?: boolean;
};

/**
 * A stretch of a screen with no box around it: vertical air and a hairline
 * above it, nothing else. Sections are how dense screens (Progress) stay
 * organised without becoming a stack of identical cards. Horizontal padding
 * belongs to the screen, so the content runs the full width of the gutter.
 */
export function Section({ children, className, first = false }: SectionProps) {
  return (
    <View className={cn("gap-3 py-6", !first && "border-t border-border", className)}>
      {children}
    </View>
  );
}
