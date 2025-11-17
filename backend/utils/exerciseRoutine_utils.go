package utils

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

func ConvertRoutineExerciseRequestToModel(req dto.RoutineExerciseRequest, eoid primitive.ObjectID) model.RoutineExercise {
	return model.RoutineExercise{
		ExerciseID:  eoid,
		Sets:        req.Sets,
		Repetitions: req.Repetitions,
		Weight:      req.Weight,
	}
}

func ConvertRoutineExerciseModelListToResponse(exercises []model.RoutineExercise) []dto.RoutineExerciseResponse {
	var routineExs []dto.RoutineExerciseResponse
	if len(exercises) == 0 {
		return []dto.RoutineExerciseResponse{}
	}
	for _, ex := range exercises {
		routineEx := dto.RoutineExerciseResponse{
			ExerciseID:  ex.ExerciseID.Hex(),
			Sets:        ex.Sets,
			Repetitions: ex.Repetitions,
			Weight:      ex.Weight,
		}

		routineExs = append(routineExs, routineEx)
	}
	return routineExs
}

func ConvertRoutineExerciseListRequestToModel(exercises []dto.RoutineExerciseRequest) []model.RoutineExercise {
	var routineExs []model.RoutineExercise
	if len(exercises) == 0 {
		return []model.RoutineExercise{}
	}
	for _, ex := range exercises {
		var eoid primitive.ObjectID
		if ex.ExerciseID != "" {
			id, err := primitive.ObjectIDFromHex(ex.ExerciseID)
			if err == nil {
				eoid = id
			}
		}
		routineEx := model.RoutineExercise{
			ExerciseID:  eoid,
			Sets:        ex.Sets,
			Repetitions: ex.Repetitions,
			Weight:      ex.Weight,
		}
		routineExs = append(routineExs, routineEx)
	}
	return routineExs
}
