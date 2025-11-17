package dto

type TopRoutinesResponse struct {
	UserID string            `json:"userId"`
	Top3   []RoutineUsageDTO `json:"top3"`
}

type RoutineUsageDTO struct {
	RoutineID   string `json:"routineId"`
	RoutineName string `json:"routineName"`
	UsageCount  int    `json:"usageCount"`
}
type ExerciseUsageDTO struct {
	ExerciseID   string `json:"exerciseId"`
	ExerciseName string `json:"exerciseName"`
	UsageCount   int    `json:"usageCount"`
}

type MonthlyWorkout struct {
	Month         string `json:"month"`
	TotalWorkouts int    `json:"totalWorkouts"`
}

type WorkoutMonthlyFrequencyResponse struct {
	UserID          string           `json:"userId"`
	WorkoutsByMonth []MonthlyWorkout `json:"workoutsByMonth"`
}

type WeeklyWorkout struct {
	Week          string `json:"week"`
	TotalWorkouts int    `json:"totalWorkouts"`
}

type WorkoutWeeklyFrequencyResponse struct {
	UserID         string          `json:"userId"`
	WorkoutsByWeek []WeeklyWorkout `json:"workoutsByWeek"`
}
