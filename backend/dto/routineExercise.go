package dto

type RoutineExerciseRequest struct {
	ExerciseID  string  `json:"exerciseId" binding:"required"` // ID del ejercicio
	Weight      float64 `json:"weight" binding:"required"`
	Sets        int     `json:"sets" binding:"required"`
	Repetitions int     `json:"repetitions" binding:"required"`
}

type RoutineExerciseResponse struct {
	ExerciseID  string  `json:"exerciseId"`
	Weight      float64 `json:"weight"`
	Sets        int     `json:"sets"`
	Repetitions int     `json:"repetitions"`
}
