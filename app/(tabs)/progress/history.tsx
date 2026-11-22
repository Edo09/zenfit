import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { SectionList } from "react-native";

import { EmptyState } from "@/src/components/empty-state";
import { ConfirmDialog, DisplayText, useToast } from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { useAuth } from "@/src/hooks/use-auth";
import { useProfile } from "@/src/hooks/use-profile";
import { useProgress } from "@/src/hooks/use-progress";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import type { WorkoutLog } from "@/src/types/database";
import { addDays, toDateKey } from "@/src/utils/dates";
import { formatMinutes, mondayOf, trainedMinutes } from "@/src/utils/progress";

const TABULAR = { fontVariant: ["tabular-nums" as const] };

// Full workout-log list, pushed from the collapsed history section. Reuses
// the same view/delete behavior as the dashboard's history card, grouped into
// This week / Last week / Earlier.
export default function HistoryScreen() {
  const colors = useColors();
  const toast = useToast();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { profile } = useProfile(user?.id);
  const { logs, deleteLog } = useProgress();
  const [pendingDelete, setPendingDelete] = useState<WorkoutLog | null>(null);

  const formatDate = (dateStr: string) =>
    new Date(dateStr + "T00:00:00").toLocaleDateString(
      i18n.language === "es" ? "es-ES" : "en-US",
      { weekday: "short", month: "short", day: "numeric" },
    );

  const sections = useMemo(() => {
    const thisMon = mondayOf(toDateKey());
    const lastMon = addDays(thisMon, -7);
    const buckets: Record<string, WorkoutLog[]> = { week: [], last: [], earlier: [] };
    for (const log of logs) {
      if (log.date >= thisMon) buckets.week.push(log);
      else if (log.date >= lastMon) buckets.last.push(log);
      else buckets.earlier.push(log);
    }
    return [
      { key: "week", title: t("progress.groupThisWeek"), data: buckets.week },
      { key: "last", title: t("progress.groupLastWeek"), data: buckets.last },
      { key: "earlier", title: t("progress.groupEarlier"), data: buckets.earlier },
    ].filter((s) => s.data.length > 0);
  }, [logs, t]);

  const totalExercises = logs.reduce(
    (sum, log) => sum + (log.completed_exercises?.length ?? 0),
    0,
  );

  const handleConfirmDelete = async () => {
    const target = pendingDelete;
    setPendingDelete(null);
    if (target == null) return;
    try {
      await deleteLog(target.id);
      toast.show({ type: "success", message: t("progress.logDeleted") });
    } catch {
      toast.show({ type: "error", message: t("common.somethingWentWrong") });
    }
  };

  return (
    <View className="flex-1 bg-brand-dark">
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 130 }}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          logs.length > 0 ? (
            <View className="flex-row pb-6">
              <Trio value={String(logs.length)} label={t("progress.sesiones")} />
              <View style={{ width: 1, backgroundColor: colors.border }} />
              <Trio
                value={formatMinutes(trainedMinutes(logs, profile))}
                label={t("progress.entrenados")}
              />
              <View style={{ width: 1, backgroundColor: colors.border }} />
              <Trio
                value={String(totalExercises)}
                label={t("progress.ejercicios", { count: totalExercises })}
              />
            </View>
          ) : null
        }
        renderSectionHeader={({ section }) => (
          <View className="pb-1 pt-6">
            <DisplayText size={19}>{section.title}</DisplayText>
          </View>
        )}
        renderItem={({ item, index }) => (
          <View
            className="flex-row items-start gap-3 py-4"
            style={index > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
          >
            <View className="flex-1 gap-1">
              <DisplayText size={17} numberOfLines={1}>
                {item.routine_name}
              </DisplayText>
              <Text className="text-sm text-content-tertiary" style={TABULAR}>
                {item.duration_minutes != null
                  ? `${formatDate(item.date)}, ${t("progress.min", { count: item.duration_minutes })}`
                  : formatDate(item.date)}
              </Text>
              {item.notes != null && item.notes.length > 0 && (
                <Text className="mt-1 text-sm text-content-secondary" selectable>
                  {item.notes}
                </Text>
              )}
              {item.completed_exercises != null && item.completed_exercises.length > 0 && (
                <View className="mt-2 gap-1.5">
                  {item.completed_exercises.map((exName, idx) => (
                    <View key={idx} className="flex-row items-center gap-2">
                      <Icon name="check" size={14} color={colors.brandPrimaryDark} />
                      <Text className="text-sm text-content-secondary">{exName}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
            <Pressable
              onPress={() => setPendingDelete(item)}
              className="p-2"
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("progress.deleteLog")}
            >
              <Icon name="trash" size={17} color={colors.contentMuted} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="chart"
            title={t("progress.noWorkoutsLogged")}
            subtitle={t("progress.logFirstWorkout")}
          />
        }
      />

      <ConfirmDialog
        visible={pendingDelete != null}
        destructive
        title={t("progress.deleteLog")}
        message={
          pendingDelete != null
            ? t("progress.deleteConfirm", { name: pendingDelete.routine_name })
            : undefined
        }
        confirmLabel={t("common.delete")}
        onConfirm={handleConfirmDelete}
        onClose={() => setPendingDelete(null)}
      />
    </View>
  );
}

function Trio({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 items-center gap-0.5">
      <DisplayText size={24} tabular>
        {value}
      </DisplayText>
      <Text className="text-xs text-content-tertiary" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
