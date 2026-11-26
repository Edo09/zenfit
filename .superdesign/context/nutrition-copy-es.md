# Nutrition tab (Diario · Plan · Suplementos panes) — Spanish UI copy (from src/i18n/es.ts)

Resolved strings for the i18n keys this screen renders. `{{x}}` = interpolated value.

## tabs
- `tabs.home`: "Inicio"
- `tabs.routines`: "Rutinas"
- `tabs.fuel`: "Nutrición"
- `tabs.progress`: "Progreso"
- `tabs.profile`: "Perfil"
- `tabs.meals`: "Comidas"

## nutritionPlan
- `nutritionPlan.tabTitle`: "Nutrición"
- `nutritionPlan.segmentDiary`: "Diario"
- `nutritionPlan.segmentPlan`: "Plan"
- `nutritionPlan.segmentSupplements`: "Suplementos"
- `nutritionPlan.dayTypeLabel`: "Tipo de día"
- `nutritionPlan.trainingDay`: "Entrenamiento"
- `nutritionPlan.restDay`: "Descanso"
- `nutritionPlan.autoFromRoutines`: "Según tus rutinas asignadas"
- `nutritionPlan.overridden`: "Cambiado por ti"
- `nutritionPlan.targetTitle`: "Objetivo de hoy"
- `nutritionPlan.kcal`: "kcal"
- `nutritionPlan.protein`: "P"
- `nutritionPlan.carbs`: "C"
- `nutritionPlan.fat`: "G"
- `nutritionPlan.optional`: "opcional"
- `nutritionPlan.register`: "Registrar en mi diario"
- `nutritionPlan.slotHiddenToday`: "No aplica hoy"
- `nutritionPlan.coachNotes`: "Notas del coach"

## supplements
- `supplements.tierBase`: "Base"
- `supplements.tierBaseHint`: "Obligatorios"
- `supplements.tierConditional`: "Condicionales"
- `supplements.tierConditionalHint`: "Según tolerancia"
- `supplements.tierOptional`: "Opcionales"
- `supplements.tierOptionalHint`: "Menor prioridad"
- `supplements.scheduleTitle`: "Horario"
- `supplements.timing_wake`: "Al despertar"
- `supplements.timing_breakfast`: "Desayuno"
- `supplements.timing_pre_workout`: "Pre-entreno"
- `supplements.timing_intra_workout`: "Durante el entreno"
- `supplements.timing_post_workout`: "Post-entreno"
- `supplements.timing_lunch`: "Almuerzo"
- `supplements.timing_dinner`: "Cena"
- `supplements.timing_bedtime`: "Antes de dormir"
- `supplements.timing_any`: "Cualquier momento"

## meals
- `meals.diary`: "Diario"
- `meals.today`: "Hoy"
- `meals.yesterday`: "Ayer"
- `meals.previousDay`: "Día anterior"
- `meals.nextDay`: "Día siguiente"
- `meals.backToToday`: "Volver a hoy"
- `meals.dayTotal`: "Total del día"
- `meals.kcal`: "kcal"
- `meals.kcalLeft`: "{{kcal}} kcal restantes"
- `meals.kcalOver`: "{{kcal}} kcal de más"
- `meals.proteinName`: "Proteína"
- `meals.carbsName`: "Carbos"
- `meals.fatName`: "Grasa"
- `meals.breakfast`: "desayuno"
- `meals.lunch`: "almuerzo"
- `meals.dinner`: "cena"
- `meals.snack`: "merienda"
- `meals.itemCount_one`: "{{count}} alimento"
- `meals.itemCount_other`: "{{count}} alimentos"
- `meals.addFood`: "Agregar alimento"
- `meals.addToSlot`: "Agregar a {{slot}}"
- `meals.emptySlotHint`: "Nada registrado — toca para agregar"
- `meals.removeFoodItem`: "Quitar Alimento"
- `meals.removeConfirm`: '¿Quitar "{{name}}"?'
- `meals.itemRemoved`: "Alimento eliminado"
- `meals.editFood`: "Editar alimento"

## coach
- `coach.badge`: "Coach"

## home
- `home.calorieGoal`: "Meta de calorías"
- `home.setCalorieGoalHint`: "Configura tu meta diaria de calorías en tu perfil →"

## common
- `common.remove`: "Quitar"
- `common.cancel`: "Cancelar"
- `common.somethingWentWrong`: "Algo salió mal"
- `common.couldNotLoadData`: "No pudimos cargar tus datos"
- `common.retry`: "Reintentar"

## Usage notes (hand-written)
- Segment order is "Diario" · "Plan" · "Suplementos"; Diario is the default pane for every client. The control and the "Nutrición" title appear only when a coach plan or stack exists (otherwise the title is `meals.diary` "Diario").
- Plan meal-card title = the coach's own slot label (e.g. "Desayuno", "Pre-entreno"). The lowercase `meals.<type>` strings are only the fallback, and there are no `meals.pre_workout` / `meals.post_workout` keys, so workout slots always show the coach's label.
- Plan option labels ("Opción A"), foods, time hints, focus, notes, stack name, doses, purposes and supplement notes are coach-written data, not i18n strings.
- Supplement row timing = the coach's timing note if present, else `supplements.timing_<slot>` (hidden when the slot is "any" with no note). The "Horario" table groups items by timing slot in day order (wake → breakfast → pre → intra → post → lunch → dinner → bedtime → any) and joins names with " + ".
- `nutritionPlan.dayTypeLabel` "Tipo de día" exists in es.ts; the redesign uses it as the section label above the Entrenamiento/Descanso toggle. `tabs.meals` "Comidas" labels the meal list on Diario and Plan; `nutritionPlan.coachNotes` "Notas del coach" also labels the stack notes card. On the Plan target card the redesign spells the macros out with `meals.proteinName/carbsName/fatName`; the diary food-row tags use the `nutritionPlan.protein/carbs/fat` abbreviations "P / C / G".

## Proposed new strings (not in es.ts yet)
- `meals.editGoal`: "Editar meta" (text link on the Diario "Total del día" card; deep-links to the Profile calorie-goal editor)
