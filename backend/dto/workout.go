package dto

import (
	"time"
)

type WorkoutRequest struct {
	RoutineID string `json:"routineId"`
}
type WorkoutUpdateRequest struct {
	Date      time.Time `json:"date" binding:"required"`
	Duration  int       `json:"duration" binding:"required"`
	RoutineID string    `json:"routineId"`
}

type WorkoutResponse struct {
	ID        string                    `json:"_id"`
	UserID    string                    `json:"userId"`
	Exercises []RoutineExerciseResponse `json:"exercises"`
	RoutineID string                    `json:"routineId"`
	Date      time.Time                 `json:"date"`
	Duration  int                       `json:"duration"`
}

type WorkoutSearchRequest struct {
	DateTo       time.Time `form:"dateTo"`
	DateFrom     time.Time `form:"dateFrom"`
	DurationTo   int       `form:"durationTo"`
	DurationFrom int       `form:"durationFrom"`
}
