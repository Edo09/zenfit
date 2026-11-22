import React from "react";
import { useTranslation } from "react-i18next";

import { Section } from "@/src/components/ui";
import { Icon, type IconName } from "@/src/components/ui/icon";
import { PressableScale } from "@/src/lib/motion";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";

type Props = {
  /** Open the builder again; saving there replaces this plan. */
  onNewPlan: () => void;
  onDelete: () => void;
  /** A delete is in flight. */
  busy?: boolean;
  /** No connection: both actions need one. */
  offline?: boolean;
};

/**
 * What you can do with a plan you made yourself: make another, or remove it.
 * Two flush rows under the plan, in the same shape as the "log it" rows.
 */
export function AiPlanActions({ onNewPlan, onDelete, busy = false, offline = false }: Props) {
  const { t } = useTranslation();
  const colors = useColors();
  const disabled = busy || offline;

  return (
    <Section className="mt-2 gap-0">
      <Text className="pb-3 text-sm text-content-tertiary">{t("aiNutrition.madeWithAi")}</Text>
      <ActionRow
        icon="sparkles"
        title={t("aiNutrition.newPlan")}
        subtitle={offline ? t("common.requiresInternet") : t("aiNutrition.newPlanHint")}
        iconColor={colors.brandAccent}
        iconBackground={colors.brandAccentSoft}
        borderColor={colors.border}
        disabled={disabled}
        onPress={onNewPlan}
      />
      <ActionRow
        icon="trash"
        title={t("aiNutrition.deletePlan")}
        titleClassName="text-error"
        iconColor={colors.error}
        iconBackground={colors.errorSoft}
        borderColor={colors.border}
        disabled={disabled}
        onPress={onDelete}
      />
    </Section>
  );
}

function ActionRow({
  icon,
  title,
  subtitle,
  titleClassName = "text-content-primary",
  iconColor,
  iconBackground,
  borderColor,
  disabled,
  onPress,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  titleClassName?: string;
  iconColor: string;
  iconBackground: string;
  borderColor: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      haptic
      scaleTo={0.98}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled }}
      className={`flex-row items-center gap-3 py-3 ${disabled ? "opacity-50" : ""}`}
      style={{ borderTopWidth: 1, borderTopColor: borderColor }}
    >
      <View
        className="h-9 w-9 items-center justify-center rounded-full"
        style={{ backgroundColor: iconBackground }}
      >
        <Icon name={icon} size={16} color={iconColor} />
      </View>
      <View className="flex-1">
        <Text className={`text-base font-bold ${titleClassName}`}>{title}</Text>
        {subtitle != null && <Text className="text-sm text-content-tertiary">{subtitle}</Text>}
      </View>
    </PressableScale>
  );
}
