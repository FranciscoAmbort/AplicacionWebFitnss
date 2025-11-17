package dto

type RoutineRequest struct {
	Name      string                   `json:"name" binding:"required"`
	Exercises []RoutineExerciseRequest `json:"exercises"`
}

type RoutineResponse struct {
	ID        string                    `json:"id"`
	Name      string                    `json:"name"`
	UserID    string                    `json:"userId"`
	Exercises []RoutineExerciseResponse `json:"exercises"`
}

type RoutineSearchRequest struct {
	Name string `json:"name"`
}
