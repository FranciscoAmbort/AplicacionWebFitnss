package dto

type ExerciseRequest struct {
	Name               string `json:"name" binding:"required"`
	Description        string `json:"description" binding:"required"`
	Category           string `json:"category" binding:"required"`
	MuscleGroup        string `json:"muscleGroup" binding:"required"`
	DifficultyLevel    string `json:"difficultyLevel" binding:"required"`
	Instruction        string `json:"instruction" binding:"required"`
	DemonstrativeImage string `json:"demonstrativeImage" binding:"required"`
}

type ExerciseResponse struct {
	ID                 string `json:"_id"`
	Name               string `json:"name"`
	Description        string `json:"description"`
	Category           string `json:"category"`
	MuscleGroup        string `json:"muscleGroup"`
	DifficultyLevel    string `json:"difficultyLevel"`
	Instruction        string `json:"instruction"`
	DemonstrativeImage string `json:"demonstrativeImage"`
	IdUser             string `json:"userId"`
}

type ExerciseSearchRequest struct {
	Name            string `form:"name"`
	Category        string `form:"category"`
	MuscleGroup     string `form:"muscleGroup"`
	DifficultyLevel string `form:"difficultyLevel"`
}
