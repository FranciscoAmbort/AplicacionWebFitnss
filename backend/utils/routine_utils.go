package utils

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"
)

func ConvertRoutineModelToResponse(routine model.Routine) dto.RoutineResponse {

	return dto.RoutineResponse{
		ID:        routine.ID.Hex(),
		Name:      routine.Name,
		UserID:    routine.UserID.Hex(),
		Exercises: ConvertRoutineExerciseModelListToResponse(routine.Exercises),
	}
}

func ConvertRoutineRequestToModel(routine dto.RoutineRequest) model.Routine {
	return model.Routine{
		Name:      routine.Name,
		Exercises: ConvertRoutineExerciseListRequestToModel(routine.Exercises),
	}
}
