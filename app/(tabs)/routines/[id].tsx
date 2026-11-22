import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ScrollView as RNScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";
import { AddExerciseForm } from "@/src/components/add-exercise-form";
import { ExerciseVideoModal } from "@/src/components/exercise-video-modal";
import { BOTTOM_CLEARANCE } from "@/src/components/main-nav";
import {
  Button,
  ChevronWatermark,
  ConfirmDialog,
  DisplayText,
  Input,
  LoadingBlock,
  PhotoTile,
  ProgressBar,
  Screen,
  useToast,
} from "@/src/components/ui";
import { Icon } from "@/src/components/ui/icon";
import { useAuth } from "@/src/hooks/use-auth";
import { useProfile } from "@/src/hooks/use-profile";
import { useProgress } from "@/src/hooks/use-progress";
import { useRoutineDetail, useRoutines } from "@/src/hooks/use-routines";
import { enter, enterFade, exit, pop } from "@/src/lib/motion";
import { useIsOnline } from "@/src/lib/online";
import { useLightStatusBar } from "@/src/lib/status-bar";
import { kgToUnit1, useWeightUnit } from "@/src/lib/weight-unit";
import { useRestTimer } from "@/src/providers/rest-timer-provider";
import { useColors } from "@/src/theme/colors";
import { Pressable, Text, View } from "@/src/tw";
import { AnimatedView } from "@/src/tw/animated";
import type { RoutineExercise, RoutineWithExercises } from "@/src/types/database";
import { dayLabel } from "@/src/utils/day-label";
import { getRoutineImage } from "@/src/utils/routine-image";
import { estimateMinutes, totalSets } from "@/src/utils/up-next";

// GIF/WebP demos auto-loop inline as the row thumbnail (expo-image animates
// them); real videos keep the play button — same rule as the program rows.
const IS_IMG = /\.(gif|apng|webp|png|jpe?g)$/i;
const isInlineGif = (url: string | null | undefined): boolean =>
  url != null && url !== "" && IS_IMG.test(url.split("?")[0]);

/** Seconds → mm:ss. */
function formatClock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

/** "4 × 8 · 60 kg" — the exercise target line, shared by both modes. */
function useTargetLine() {
  const weightUnit = useWeightUnit();
  return (ex: RoutineExercise) =>
    `${ex.sets} × ${ex.reps}${
      ex.weight_kg != null ? ` @ ${kgToUnit1(ex.weight_kg, weightUnit)} ${weightUnit}` : ""
    }`;
}

export default function RoutineDetailScreen() {
  const colors = useColors();
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const online = useIsOnline();
  const insets = useSafeAreaInsets();
  const targetLine = useTargetLine();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addExercise, removeExercise } = useRoutines();
  const { createLog, todaysLogs } = useProgress();
  const { user } = useAuth();
  const { profile } = useProfile(user?.id);
  useLightStatusBar();

  // Derived from the persisted routines cache — renders offline, and
  // mutations flow back in without manual refreshes.
  const { data: routine = null, isPending: loading, isError } = useRoutineDetail(id);
  const [showAddExercise, setShowAddExercise] = useState(false);
  const scrollViewRef = useRef<RNScrollView>(null);

  function openAddExerciseForm() {
    setShowAddExercise(true);
    // Wait for form to mount/animate in before scrolling to it.
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 150);
  }
  const [loggingWorkout, setLoggingWorkout] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<RoutineExercise | null>(null);
  const [showLogDialog, setShowLogDialog] = useState(false);
  const [workoutDuration, setWorkoutDuration] = useState("");
  const [workoutNotes, setWorkoutNotes] = useState("");
  // Local check overrides (keyed by exercise row id). The effective checked
  // state layers these on top of what's already logged today — see
  // isExerciseCompleted below.
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({});
  // The countdown itself lives app-wide (one rest at a time, survives leaving
  // this screen); all this screen tracks is WHICH row started it, so the right
  // row shows the live clock. Never cleared on its own — every read pairs it
  // with `restTimer.running`, so a stale id from a finished rest is inert.
  const restTimer = useRestTimer();
  const [restExId, setRestExId] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  // How-to steps expanded, per exercise row (collapsed by default).
  const [openSteps, setOpenSteps] = useState<Record<string, boolean>>({});
  // Immersive in-set mode (spec: "Active workout"). null = browsing.
  const [activeStartedAt, setActiveStartedAt] = useState<number | null>(null);

  // The exercise's step-by-step in the app language, falling back to the other.
  const stepsFor = (ex: RoutineExercise): string[] | null => {
    const c = ex.exercise;
    return (
      (i18n.language === "es" ? c?.instructions_es : c?.instructions_en) ??
      c?.instructions_en ??
      c?.instructions_es ??
      null
    );
  };

  useEffect(() => {
    if (isError) {
      toast.show({ type: "error", message: t("routines.couldNotLoad") });
      router.back();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isError]);

  const toggleRest = (ex: RoutineExercise) => {
    if (restExId === ex.id && restTimer.running) {
      restTimer.stop();
      setRestExId(null);
      return;
    }
    setRestExId(ex.id);
    // Naming the exercise is what makes the bar readable from another screen.
    restTimer.start(ex.rest_seconds || 60, ex.exercise?.name);
  };

  const handleConfirmRemove = async () => {
    const target = pendingRemove;
    setPendingRemove(null);
    if (target == null) return;
    try {
      await removeExercise(target.id);
      toast.show({ type: "success", message: t("routines.exerciseRemoved") });
    } catch {
      toast.show({ type: "error", message: t("common.somethingWentWrong") });
    }
  };

  const openDemo = (ex: RoutineExercise) => {
    if (!ex.exercise?.video_url) {
      toast.show({ type: "info", message: t("routines.noVideoYet") });
      return;
    }
    if (!online) {
      toast.show({ type: "info", message: t("common.requiresInternet") });
      return;
    }
    Haptics.selectionAsync().catch(() => {});
    setVideoUri(ex.exercise.video_url);
  };

  // Exercises already saved in one of today's logs for this routine start
  // checked, so the checkmarks survive saving, navigation, and restarts
  // (logs are persisted + offline-overlaid). Logs store exercise NAMES.
  const loggedTodayNames = useMemo(() => {
    const names = new Set<string>();
    for (const log of todaysLogs) {
      if (log.routine_id !== id) continue;
      for (const n of log.completed_exercises ?? []) names.add(n);
    }
    return names;
  }, [todaysLogs, id]);

  const isExerciseCompleted = (ex: RoutineExercise): boolean =>
    completedExercises[ex.id] ??
    (ex.exercise != null && loggedTodayNames.has(ex.exercise.name));

  const setExerciseCompleted = (ex: RoutineExercise, done: boolean) => {
    if (done) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setCompletedExercises((prev) => ({ ...prev, [ex.id]: done }));
  };

  const toggleExercise = (ex: RoutineExercise) =>
    setExerciseCompleted(ex, !isExerciseCompleted(ex));

  const openLogDialog = () => {
    setWorkoutDuration(
      activeStartedAt != null
        ? String(Math.max(1, Math.round((Date.now() - activeStartedAt) / 60000)))
        : profile?.session_duration
          ? String(profile.session_duration)
          : "",
    );
    setWorkoutNotes("");
    setShowLogDialog(true);
  };

  const handleLogWorkout = async (durationVal: string, notesVal: string) => {
    if (!routine) return;
    setLoggingWorkout(true);

    const completedNames = routine.routine_exercises
      .filter((ex) => isExerciseCompleted(ex))
      .map((ex) => ex.exercise?.name)
      .filter((name): name is string => !!name);

    try {
      await createLog({
        routine_id: routine.id,
        routine_name: routine.name,
        duration_minutes: durationVal ? parseInt(durationVal, 10) : undefined,
        notes: notesVal.trim() || undefined,
        completed_exercises: completedNames.length > 0 ? completedNames : null,
      });
      toast.show({ type: "success", message: t("routines.workoutLogged") });
      setShowLogDialog(false);
      setWorkoutDuration("");
      setWorkoutNotes("");
      setCompletedExercises({});
      setActiveStartedAt(null);
    } catch {
      toast.show({ type: "error", message: t("common.somethingWentWrong") });
    } finally {
      setLoggingWorkout(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-brand-dark">
        <LoadingBlock />
      </View>
    );
  }

  if (!routine) return null;

  // Coach-assigned routines are read-only for the client (no add/remove exercises).
  const isAssigned = routine.assigned_by != null;
  const day = dayLabel(routine.day_of_week, t);

  const logDialog = (
    <AlertDialog isOpen={showLogDialog} onClose={() => setShowLogDialog(false)} size="md">
      <AlertDialogBackdrop />
      <AlertDialogContent className="bg-surface border-border rounded-3xl gap-4 p-6">
        <AlertDialogHeader>
          <DisplayText size={19}>{t("progress.logAWorkout")}</DisplayText>
        </AlertDialogHeader>
        <AlertDialogBody className="gap-4">
          <Text className="text-sm text-content-secondary mb-1">
            {t("routines.greatJob")}
          </Text>
          <Input
            label={t("progress.duration")}
            keyboardType="number-pad"
            placeholder="45"
            value={workoutDuration}
            onChangeText={setWorkoutDuration}
          />
          <Input
            label={t("progress.notes")}
            placeholder={t("progress.notesPlaceholder")}
            value={workoutNotes}
            onChangeText={setWorkoutNotes}
            containerClassName="mt-2"
          />
        </AlertDialogBody>
        <AlertDialogFooter className="mt-4 flex-row gap-2">
          <View className="flex-1">
            <Button variant="secondary" onPress={() => setShowLogDialog(false)} className="w-full">
              {t("common.cancel")}
            </Button>
          </View>
          <View className="flex-1">
            <Button
              onPress={() => handleLogWorkout(workoutDuration, workoutNotes)}
              loading={loggingWorkout}
              className="w-full"
            >
              {t("common.save")}
            </Button>
          </View>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  // ---- Immersive in-set mode -------------------------------------------
  if (activeStartedAt != null) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ActiveWorkout
          routine={routine}
          startedAt={activeStartedAt}
          isCompleted={isExerciseCompleted}
          onCompleteExercise={(ex) => setExerciseCompleted(ex, true)}
          onClose={() => setActiveStartedAt(null)}
          onFinish={openLogDialog}
          onOpenDemo={openDemo}
        />
        {logDialog}
        <ExerciseVideoModal uri={videoUri} onClose={() => setVideoUri(null)} />
      </>
    );
  }

  // ---- Browsing mode ---------------------------------------------------
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <Screen
        keyboard
        scrollRef={scrollViewRef}
        contentContainerClassName="px-0 py-0 pb-8 gap-0"
        footer={
          <View
            className="px-5 pt-3 bg-brand-dark border-t border-border"
            style={{ paddingBottom: BOTTOM_CLEARANCE + insets.bottom }}
          >
            <Button
              size="md"
              icon="play"
              className="w-full py-3"
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                setActiveStartedAt(Date.now());
              }}
            >
              {t("routines.startWorkout")}
            </Button>
            {/* Manual-checklist path: ticking exercises here is local state
                until a log is saved — without this, browsing-mode checks had
                no way to persist unless the user also went through the full
                Start-workout immersive flow. */}
            {routine.routine_exercises.some((ex) => isExerciseCompleted(ex)) && (
              <Button
                variant="secondary"
                size="md"
                icon="check"
                haptic={false}
                onPress={openLogDialog}
                className="w-full py-3 mt-2"
              >
                {t("routines.finishWorkout")}
              </Button>
            )}
          </View>
        }
      >
        {/* Photo hero — back / info, badges, title, meta. The photo carries the
            app's cobalt treatment; the bottom corners echo the Home field. */}
        <PhotoTile
          source={getRoutineImage(routine.name)}
          height={300}
          radius={0}
          scrim="bottom"
          style={{ borderBottomLeftRadius: 28, borderBottomRightRadius: 28 }}
        >
          <View
            className="flex-row items-center justify-between px-5"
            style={{ paddingTop: insets.top + 8 }}
          >
            <HeroIconButton
              icon="arrow-left"
              label={t("common.back")}
              onPress={() => router.back()}
            />
            <HeroIconButton
              icon="info"
              label={t("common.info")}
              onPress={() => setShowInfo(true)}
            />
          </View>

          <View className="flex-1 items-start justify-end gap-2 px-5 pb-6">
            <View className="flex-row flex-wrap items-center gap-2">
              {isAssigned && (
                <View
                  className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
                  style={{ backgroundColor: colors.brandPrimary }}
                >
                  <Icon name="award" size={13} color={colors.onAccent} />
                  <Text className="text-xs font-bold text-on-accent">
                    {t("coach.assignedBadge")}
                  </Text>
                </View>
              )}
              {day != null && (
                <View
                  className="rounded-full px-3 py-1"
                  style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
                >
                  <Text className="text-xs font-bold text-on-hero">
                    {t("routines.every", { day })}
                  </Text>
                </View>
              )}
            </View>
            <DisplayText size={34} className="text-on-hero" numberOfLines={3}>
              {routine.name}
            </DisplayText>
            {routine.description != null && routine.description.length > 0 && (
              <Text className="text-base" style={{ color: "rgba(255,255,255,0.8)" }} numberOfLines={1}>
                {routine.description}
              </Text>
            )}
            {routine.routine_exercises.length > 0 && (
              <Text className="text-sm font-semibold text-on-hero">
                {[
                  t("coach.exercisesCount", { count: routine.routine_exercises.length }),
                  t("home.setsCount", { count: totalSets(routine) }),
                  estimateMinutes(routine) != null
                    ? t("home.minutesApprox", { count: estimateMinutes(routine) })
                    : null,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
            )}
          </View>
        </PhotoTile>

        <View className="px-5 pt-7">
          <DisplayText size={22}>{t("routines.exerciseList")}</DisplayText>

          <View className="mt-1">
            {routine.routine_exercises.map((ex, index) => {
              const isCompleted = isExerciseCompleted(ex);
              const isResting = restExId === ex.id && restTimer.running;
              const restLabel = formatClock(
                isResting ? restTimer.remaining : ex.rest_seconds || 60,
              );
              const steps = stepsFor(ex);
              const stepsOpen = !!openSteps[ex.id];
              const gif = isInlineGif(ex.exercise?.video_url);
              return (
                <AnimatedView key={ex.id} exiting={exit()}>
                  <View
                    className={`gap-3 py-4 ${isCompleted ? "opacity-55" : ""}`}
                    style={
                      index > 0
                        ? { borderTopWidth: 1, borderTopColor: colors.border }
                        : undefined
                    }
                  >
                    <View className="flex-row items-center gap-3.5">
                      {/* Demo slot: the looping form GIF when there is one,
                          otherwise the exercise's position in the routine. */}
                      <Pressable
                        onPress={() => openDemo(ex)}
                        className="h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-surface-elevated"
                        accessibilityRole="button"
                        accessibilityLabel={t("routines.watchDemo")}
                      >
                        {gif ? (
                          <Image
                            source={{ uri: ex.exercise!.video_url! }}
                            style={{ width: "100%", height: "100%" }}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                            transition={150}
                          />
                        ) : (
                          <DisplayText size={22} tabular className="text-content-tertiary">
                            {String(index + 1).padStart(2, "0")}
                          </DisplayText>
                        )}
                        {ex.exercise?.video_url != null && !gif && (
                          <View className="absolute bottom-1 right-1">
                            <Icon name="play" size={12} color={colors.brandPrimaryDark} />
                          </View>
                        )}
                      </Pressable>

                      {/* Name + target — opens the demo. The name wraps: exercise
                          names run long and truncating them loses the movement. */}
                      <Pressable onPress={() => openDemo(ex)} className="flex-1 gap-1">
                        <DisplayText size={17} numberOfLines={3}>
                          {ex.exercise?.name}
                        </DisplayText>
                        <Text
                          className="text-base font-bold text-content-secondary"
                          style={{ fontVariant: ["tabular-nums"] }}
                        >
                          {targetLine(ex)}
                        </Text>
                      </Pressable>

                      {!isAssigned && (
                        <Pressable
                          onPress={() => setPendingRemove(ex)}
                          hitSlop={8}
                          className="p-1"
                          accessibilityRole="button"
                          accessibilityLabel={t("routines.removeExercise")}
                        >
                          <Icon name="trash" size={17} color={colors.contentMuted} />
                        </Pressable>
                      )}

                      <Pressable
                        onPress={() => toggleExercise(ex)}
                        hitSlop={8}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isCompleted }}
                      >
                        {/* Keyed by state so the disc pops on every toggle */}
                        <AnimatedView key={isCompleted ? "done" : "todo"} entering={pop()}>
                          {isCompleted ? (
                            <View
                              className="h-8 w-8 items-center justify-center rounded-full"
                              style={{ backgroundColor: colors.brandPrimary }}
                            >
                              <Icon name="check" size={17} color={colors.onAccent} strokeWidth={2.6} />
                            </View>
                          ) : (
                            <View
                              className="h-8 w-8 rounded-full"
                              style={{ borderWidth: 2, borderColor: colors.borderStrong }}
                            />
                          )}
                        </AnimatedView>
                      </Pressable>
                    </View>

                    {/* Rest timer + how-to, indented under the name */}
                    <View className="flex-row flex-wrap items-center gap-2" style={{ paddingLeft: 70 }}>
                      <Pressable
                        onPress={() => toggleRest(ex)}
                        className="flex-row items-center gap-2 rounded-full px-3.5 py-2"
                        style={{
                          backgroundColor: isResting ? colors.brandPrimary : colors.surfaceElevated,
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={t("routines.restBetweenSets")}
                      >
                        <Icon
                          name={isResting ? "pause" : "timer"}
                          size={15}
                          color={isResting ? colors.onAccent : colors.contentTertiary}
                        />
                        <Text
                          className="text-sm font-bold"
                          style={{
                            fontVariant: ["tabular-nums"],
                            color: isResting ? colors.onAccent : colors.contentPrimary,
                          }}
                        >
                          {restLabel}
                        </Text>
                        <Text
                          className="text-sm"
                          style={{ color: isResting ? colors.onFieldDim : colors.contentTertiary }}
                        >
                          {t("routines.restBetweenSets")}
                        </Text>
                      </Pressable>

                      {steps != null && steps.length > 0 && (
                        <Pressable
                          onPress={() =>
                            setOpenSteps((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                          }
                          className="flex-row items-center gap-1 py-2"
                          accessibilityRole="button"
                          accessibilityState={{ expanded: stepsOpen }}
                          accessibilityLabel={t("routines.howTo")}
                        >
                          <Text className="text-sm font-bold text-brand-primary-dark">
                            {t("routines.howTo")}
                          </Text>
                          <Icon
                            name={stepsOpen ? "chevron-up" : "chevron-down"}
                            size={15}
                            color={colors.brandPrimaryDark}
                          />
                        </Pressable>
                      )}
                    </View>

                    {stepsOpen && steps != null && (
                      <View className="gap-2.5" style={{ paddingLeft: 70 }}>
                        {steps.map((step, i) => (
                          <View key={i} className="flex-row gap-2.5">
                            <View className="mt-0.5 h-5 w-5 items-center justify-center rounded-full bg-brand-primary-soft">
                              <Text
                                className="text-[11px] font-bold text-brand-primary-dark"
                                style={{ fontVariant: ["tabular-nums"] }}
                              >
                                {i + 1}
                              </Text>
                            </View>
                            <Text className="flex-1 text-[14px] leading-[20px] text-content-secondary">
                              {step}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </AnimatedView>
              );
            })}

            {/* Add exercise form — hidden for coach-assigned routines */}
            {isAssigned ? null : showAddExercise ? (
              <AnimatedView entering={enter()} exiting={exit()} className="pt-3">
                <AddExerciseForm
                  onAdd={async (entry) => {
                    await addExercise({
                      routine_id: routine.id,
                      exercise_id: entry.exercise.id,
                      exercise: entry.exercise,
                      sets: entry.sets,
                      reps: entry.reps,
                      weight_kg: entry.weight_kg,
                    });
                    setShowAddExercise(false);
                  }}
                  onCancel={() => setShowAddExercise(false)}
                />
              </AnimatedView>
            ) : (
              <Pressable
                onPress={openAddExerciseForm}
                accessibilityRole="button"
                className="flex-row items-center gap-3 py-4"
                style={
                  routine.routine_exercises.length > 0
                    ? { borderTopWidth: 1, borderTopColor: colors.border }
                    : undefined
                }
              >
                <View
                  className="h-10 w-10 items-center justify-center rounded-full"
                  style={{ backgroundColor: colors.brandPrimarySoft }}
                >
                  <Icon name="plus" size={18} color={colors.brandPrimaryDark} />
                </View>
                <Text className="text-base font-bold text-brand-primary-dark">
                  {t("routines.addExerciseButton")}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </Screen>

      <ConfirmDialog
        visible={pendingRemove != null}
        destructive
        title={t("routines.removeExercise")}
        message={
          pendingRemove != null
            ? t("routines.removeConfirm", { name: pendingRemove.exercise?.name })
            : undefined
        }
        confirmLabel={t("common.remove")}
        onConfirm={handleConfirmRemove}
        onClose={() => setPendingRemove(null)}
      />

      <AlertDialog isOpen={showInfo} onClose={() => setShowInfo(false)} size="md">
        <AlertDialogBackdrop />
        <AlertDialogContent className="bg-surface border-border rounded-3xl gap-3 p-6">
          <AlertDialogHeader>
            <DisplayText size={19}>{routine.name}</DisplayText>
          </AlertDialogHeader>
          <AlertDialogBody className="gap-2">
            {routine.description ? (
              <Text className="text-content-secondary text-sm">{routine.description}</Text>
            ) : null}
            {day != null ? (
              <Text className="text-content-tertiary text-sm">
                {t("routines.every", { day })}
              </Text>
            ) : null}
            <Text className="text-content-tertiary text-sm">
              {t("routines.exercises", { count: routine.routine_exercises.length })}
            </Text>
          </AlertDialogBody>
          <AlertDialogFooter>
            <Button variant="secondary" onPress={() => setShowInfo(false)} className="w-full">
              {t("common.close")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {logDialog}

      <ExerciseVideoModal uri={videoUri} onClose={() => setVideoUri(null)} />
    </>
  );
}

/** Translucent round control sitting on the photo hero or the cobalt stage. */
function HeroIconButton({
  icon,
  label,
  onPress,
  tone = "photo",
}: {
  icon: "arrow-left" | "info" | "x";
  label: string;
  onPress: () => void;
  tone?: "photo" | "field";
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center rounded-full"
      style={{
        backgroundColor: tone === "field" ? "rgba(255,255,255,0.18)" : "rgba(5,5,6,0.5)",
      }}
    >
      <Icon name={icon} size={20} color="#fff" />
    </Pressable>
  );
}

/**
 * The signature immersive screen: one exercise at a time on a full cobalt
 * stage. The set you're on is the biggest thing on screen (readable at arm's
 * length between sets), with pips for the target sets and a white "Complete
 * set" that advances through the routine.
 */
function ActiveWorkout({
  routine,
  startedAt,
  isCompleted,
  onCompleteExercise,
  onClose,
  onFinish,
  onOpenDemo,
}: {
  routine: RoutineWithExercises;
  startedAt: number;
  isCompleted: (ex: RoutineExercise) => boolean;
  onCompleteExercise: (ex: RoutineExercise) => void;
  onClose: () => void;
  onFinish: () => void;
  onOpenDemo: (ex: RoutineExercise) => void;
}) {
  const colors = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const targetLine = useTargetLine();
  const exercises = routine.routine_exercises;

  const [index, setIndex] = useState(() => {
    const firstTodo = exercises.findIndex((ex) => !isCompleted(ex));
    return firstTodo === -1 ? 0 : firstTodo;
  });
  const [setsDone, setSetsDone] = useState<Record<string, number>>({});
  const [elapsed, setElapsed] = useState(() => Math.floor((Date.now() - startedAt) / 1000));

  useEffect(() => {
    const timer = setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAt) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, [startedAt]);

  const current = exercises[index];
  const doneCount = exercises.filter((ex) => isCompleted(ex)).length;

  if (current == null) {
    return (
      <View className="flex-1 items-center justify-center bg-brand-dark px-8 gap-4">
        <Text className="text-center text-content-tertiary">
          {t("routines.noRoutinesFound")}
        </Text>
        <Button variant="secondary" onPress={onClose}>
          {t("common.close")}
        </Button>
      </View>
    );
  }

  const targetSets = Math.max(1, current.sets);
  const done = Math.min(targetSets, setsDone[current.id] ?? (isCompleted(current) ? targetSets : 0));

  const completeSet = () => {
    const next = done + 1;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setSetsDone((prev) => ({ ...prev, [current.id]: next }));
    if (next >= targetSets) {
      onCompleteExercise(current);
      // Give the pip fill a beat before moving on
      setTimeout(() => setIndex((i) => Math.min(exercises.length - 1, i + 1)), 350);
    }
  };

  const setNumber = Math.min(done + 1, targetSets);

  return (
    <View className="flex-1 overflow-hidden" style={{ backgroundColor: colors.brandPrimary }}>
      <ChevronWatermark
        size={470}
        color={colors.fieldDeep}
        right={-140}
        bottom={BOTTOM_CLEARANCE + insets.bottom - 40}
      />
      <AnimatedView
        entering={enterFade()}
        className="flex-1"
        style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + BOTTOM_CLEARANCE }}
      >
        {/* Close · name · timer */}
        <View className="flex-row items-center gap-3 px-5">
          <HeroIconButton icon="x" tone="field" label={t("common.close")} onPress={onClose} />
          <View className="flex-1">
            <DisplayText size={17} className="text-on-accent" numberOfLines={1}>
              {routine.name}
            </DisplayText>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Icon name="timer" size={15} color={colors.onFieldDim} />
            <DisplayText size={16} tabular className="text-on-accent">
              {formatClock(elapsed)}
            </DisplayText>
          </View>
        </View>

        {/* Routine progress */}
        <View className="mt-5 flex-row items-center gap-3 px-5">
          <View className="flex-1">
            <ProgressBar
              value={doneCount / exercises.length}
              height={8}
              color={colors.onAccent}
              trackColor="rgba(255,255,255,0.22)"
            />
          </View>
          <DisplayText size={15} tabular className="text-on-accent">
            {t("routines.exerciseProgress", {
              current: doneCount,
              total: exercises.length,
            })}
          </DisplayText>
        </View>

        {/* Current exercise */}
        <View className="flex-1 justify-center gap-5 px-5">
          <Pressable
            onPress={() => onOpenDemo(current)}
            accessibilityRole="button"
            accessibilityLabel={t("routines.watchDemo")}
            className="h-32 w-32 items-center justify-center self-start overflow-hidden rounded-3xl"
            style={{ backgroundColor: "rgba(255,255,255,0.16)" }}
          >
            {isInlineGif(current.exercise?.video_url) ? (
              <Image
                source={{ uri: current.exercise!.video_url! }}
                style={{ width: "100%", height: "100%" }}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
              />
            ) : (
              <View
                className="h-14 w-14 items-center justify-center rounded-full"
                style={{ backgroundColor: colors.onAccent }}
              >
                <Icon
                  name="play"
                  size={22}
                  color={colors.brandPrimary}
                  fill={colors.brandPrimary}
                  style={{ marginLeft: 2 }}
                />
              </View>
            )}
          </Pressable>

          <View className="gap-1.5">
            <DisplayText size={30} weight="bold" className="text-on-accent" numberOfLines={3}>
              {current.exercise?.name}
            </DisplayText>
            <Text className="text-lg font-semibold text-on-field-dim">{targetLine(current)}</Text>
          </View>

          {/* The set you're on — the loudest thing on the stage */}
          <View className="gap-3">
            <View className="flex-row items-baseline gap-3">
              <DisplayText size={112} weight="black" tabular className="text-on-accent">
                {String(setNumber)}
              </DisplayText>
              <View className="gap-0.5">
                <Text className="text-lg font-bold text-on-accent">
                  {t("routines.setWord")}
                </Text>
                <Text className="text-base text-on-field-dim">
                  {t("routines.ofTotal", { total: targetSets })}
                </Text>
              </View>
            </View>
            <View className="flex-row gap-2">
              {Array.from({ length: targetSets }).map((_, i) => (
                <View
                  key={i}
                  className="rounded-full"
                  style={{
                    width: i === done ? 28 : 10,
                    height: 10,
                    backgroundColor: i <= done ? colors.onAccent : "rgba(255,255,255,0.28)",
                    opacity: i < done ? 0.55 : 1,
                  }}
                />
              ))}
            </View>
          </View>
        </View>

        {/* prev · Complete set · next */}
        <View className="flex-row items-center gap-3 px-5">
          <Pressable
            onPress={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            accessibilityRole="button"
            accessibilityLabel={t("routines.previousExercise")}
            className={`h-14 w-14 items-center justify-center rounded-full ${index === 0 ? "opacity-40" : ""}`}
            style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
          >
            <Icon name="chevron-left" size={22} color="#fff" />
          </Pressable>

          <Button
            variant="inverse"
            size="lg"
            containerClassName="flex-1"
            icon="check"
            onPress={completeSet}
            disabled={done >= targetSets}
          >
            {t("routines.completeSet")}
          </Button>

          <Pressable
            onPress={() => setIndex((i) => Math.min(exercises.length - 1, i + 1))}
            disabled={index === exercises.length - 1}
            accessibilityRole="button"
            accessibilityLabel={t("routines.nextExercise")}
            className={`h-14 w-14 items-center justify-center rounded-full ${index === exercises.length - 1 ? "opacity-40" : ""}`}
            style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
          >
            <Icon name="chevron-right" size={22} color="#fff" />
          </Pressable>
        </View>

        <Pressable
          onPress={onFinish}
          accessibilityRole="button"
          className="mt-1 items-center py-4"
        >
          <Text className="text-sm font-bold text-on-field-dim">
            {t("routines.finishWorkout")}
          </Text>
        </Pressable>
      </AnimatedView>
    </View>
  );
}
