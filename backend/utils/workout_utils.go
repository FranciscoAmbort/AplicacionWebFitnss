package utils

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

func ConvertWorkoutModelToResponse(w model.Workout) dto.WorkoutResponse {
	exercises := []dto.RoutineExerciseResponse{}

	for _, exercise := range w.Exercises {
		e := dto.RoutineExerciseResponse{
			Weight:      exercise.Weight,
			Repetitions: exercise.Repetitions,
			Sets:        exercise.Sets,
			ExerciseID:  exercise.ExerciseID.Hex(),
		}
		exercises = append(exercises, e)
	}

	return dto.WorkoutResponse{
		RoutineID: w.RoutineID.Hex(),
		UserID:    w.UserID.Hex(),
		ID:        w.ID.Hex(),
		Date:      w.Date,
		Duration:  w.Duration,
		Exercises: exercises,
	}
}

func ConvertWorkoutRequestToModel(w dto.WorkoutRequest) model.Workout {
	var routineID primitive.ObjectID
	if w.RoutineID != "" {
		routineID, _ = primitive.ObjectIDFromHex(w.RoutineID)
	}
	return model.Workout{
		Exercises: []model.RoutineExercise{},
		RoutineID: routineID,
	}
}

func ConvertWorkoutUpdateRequestToModel(w dto.WorkoutUpdateRequest) model.Workout {
	var routineID primitive.ObjectID
	if w.RoutineID != "" {
		routineID, _ = primitive.ObjectIDFromHex(w.RoutineID)
	}
	return model.Workout{
		Date:      w.Date,
		Duration:  w.Duration,
		Exercises: []model.RoutineExercise{},
		RoutineID: routineID,
	}
}
