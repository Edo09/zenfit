import React from "react";

import { ZyronMark, ZyronWordmark } from "@/src/components/brand-mark";
import { DisplayText, Field } from "@/src/components/ui";
import { useLightStatusBar } from "@/src/lib/status-bar";
import { useColors } from "@/src/theme/colors";
import { View } from "@/src/tw";

/**
 * Top of the sign-in and sign-up screens: the ZYRON mark and wordmark in white
 * on the cobalt field, with one line underneath. Left-aligned like the rest of
 * the app. `right` holds an optional corner control (the language switch).
 */
export function AuthHeader({
  line,
  right,
}: {
  /** The sentence under the lockup (tagline on sign-in, "Create account" on sign-up). */
  line: string;
  right?: React.ReactNode;
}) {
  const colors = useColors();
  useLightStatusBar();
  return (
    <Field radius={36} className="pb-9">
      <View className="flex-row items-start justify-between">
        <View className="gap-4">
          <ZyronMark size={52} color={colors.onAccent} />
          <ZyronWordmark size={15} color={colors.onAccent} />
        </View>
        {right}
      </View>
      <DisplayText size={34} className="mt-10 text-on-accent" style={{ maxWidth: "88%" }}>
        {line}
      </DisplayText>
    </Field>
  );
}
