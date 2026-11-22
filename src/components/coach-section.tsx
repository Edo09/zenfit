import { Image } from "expo-image";
import React from "react";
import { useTranslation } from "react-i18next";
import { Linking } from "react-native";

import { MembershipCard } from "@/src/components/membership-card";
import { Button, DisplayText, Section } from "@/src/components/ui";
import { useCoach, useHasCoach } from "@/src/hooks/use-coach";
import { useMembership } from "@/src/hooks/use-membership";
import { useColors } from "@/src/theme/colors";
import { Text, View } from "@/src/tw";
import { Icon } from "@/src/components/ui/icon";

// Client-side coaching surface: who your coach is, a WhatsApp shortcut, and
// your membership status. All read-only — the coach manages everything on web.
export function CoachSection() {
  const { t } = useTranslation();
  const colors = useColors();
  const { coach } = useCoach();
  const { membership } = useMembership();
  const hasCoach = useHasCoach();

  const hasWhatsapp = coach?.whatsapp != null && coach.whatsapp !== "";

  // The coach profile is readable by every client, so its mere existence
  // proves nothing — a self-serve user must not be shown a coach they don't
  // have. useHasCoach() checks for actual assigned work instead.
  if (!hasCoach) return null;

  const openWhatsapp = () => {
    if (!hasWhatsapp) return;
    const digits = coach!.whatsapp!.replace(/[^0-9]/g, "");
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(t("coach.whatsappPrefill"))}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <>
      <Section className="mt-4">
        <DisplayText size={17}>{t("coach.yourCoach")}</DisplayText>

        <View className="flex-row items-center gap-3">
          {coach?.avatar_url != null && coach.avatar_url !== "" ? (
            <Image
              source={{ uri: coach.avatar_url }}
              style={{ width: 44, height: 44, borderRadius: 22 }}
              contentFit="cover"
              transition={200}
            />
          ) : (
            <View className="h-11 w-11 items-center justify-center rounded-full bg-info-soft">
              <Icon name="user" size={22} color={colors.brandPrimaryDark} />
            </View>
          )}
          <Text className="flex-1 text-base font-semibold text-content-primary">
            {coach?.display_name ?? t("coach.noCoachYet")}
          </Text>
        </View>

        {hasWhatsapp && (
          <Button variant="secondary" icon="message-circle" onPress={openWhatsapp}>
            {t("coach.contactWhatsapp")}
          </Button>
        )}
      </Section>

      <MembershipCard membership={membership} />
    </>
  );
}
