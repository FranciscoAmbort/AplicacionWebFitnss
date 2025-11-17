package utils

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"
)

func ConvertExerciseModelToResponse(exercise model.Exercise) dto.ExerciseResponse {
	return dto.ExerciseResponse{
		ID:                 exercise.ID.Hex(),
		Name:               exercise.Name,
		Description:        exercise.Description,
		Category:           exercise.Category,
		MuscleGroup:        exercise.MuscleGroup,
		DifficultyLevel:    exercise.DifficultyLevel,
		Instruction:        exercise.Instructions,
		DemonstrativeImage: exercise.DemoImage,
		IdUser:             exercise.CreatedByUserID.Hex(),
	}
}
func ConvertExerciseRequestToModel(exercise dto.ExerciseRequest) model.Exercise {
	return model.Exercise{
		Name:            exercise.Name,
		Description:     exercise.Description,
		Category:        exercise.Category,
		MuscleGroup:     exercise.MuscleGroup,
		DifficultyLevel: exercise.DifficultyLevel,
		DemoImage:       exercise.DemonstrativeImage,
		Instructions:    exercise.Instruction,
	}
}
