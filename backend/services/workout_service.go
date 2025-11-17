package services

import (
	"errors"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/repositories"
	"gorilas-trabajo/backend/utils"
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type WorkoutServiceInterface interface {
	CreateWorkout(workout dto.WorkoutRequest, id string) (dto.WorkoutResponse, error)
	DeleteWorkout(id string) error
	UpdateWorkout(id string, workout dto.WorkoutUpdateRequest) (dto.WorkoutResponse, error)
	GetWorkout(filters dto.WorkoutSearchRequest) ([]dto.WorkoutResponse, error)
	GetWorkoutById(id string) (dto.WorkoutResponse, error)
	GetWorkoutByUser(idUser string) ([]dto.WorkoutResponse, error)
	GetWorkoutByRoutine(idRoutine string) ([]dto.WorkoutResponse, error)
	AddExerciseToWorkout(workoutID string, exercise dto.RoutineExerciseRequest) error
	UpdateExerciseInWorkout(workoutID, exerciseID string, exercise dto.RoutineExerciseRequest) error
	RemoveExerciseFromWorkout(workoutID, exerciseID string) error
	FinishWorkout(idW string) (dto.WorkoutResponse, error)
}

type WorkoutService struct {
	repository        repositories.WorkoutRepositoryInterface
	routineRepository repositories.RoutineRepositoryInterface
}

func NewWorkoutService(repository repositories.WorkoutRepositoryInterface, routineRepository repositories.RoutineRepositoryInterface) *WorkoutService {
	return &WorkoutService{
		repository:        repository,
		routineRepository: routineRepository,
	}
}

func (service *WorkoutService) CreateWorkout(workout dto.WorkoutRequest, id string) (dto.WorkoutResponse, error) {
	workoutModel := utils.ConvertWorkoutRequestToModel(workout)
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("invalid user ID") //"invalid user ID",Técnicamente el error es "invalid user ID format", no un error del servidor.
	}
	workoutModel.UserID = oid
	workoutModel.Date = time.Now()
	workoutModel.Duration = 0

	if workout.RoutineID != "" {
		routineOID, err := primitive.ObjectIDFromHex(workout.RoutineID)
		if err != nil {
			return dto.WorkoutResponse{}, errors.New("invalid routine ID format")
		}

		routineModel, err := service.routineRepository.GetRoutineById(routineOID)
		if err != nil {
			return dto.WorkoutResponse{}, errors.New("routine not found")
		}
		workoutModel.Exercises = routineModel.Exercises
	}

	workoutCreated, err := service.repository.CreateWorkout(workoutModel)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("could not create workout")
	}

	workoutResponse := utils.ConvertWorkoutModelToResponse(workoutModel)
	oid, ok := workoutCreated.InsertedID.(primitive.ObjectID)
	if ok {
		workoutResponse.ID = oid.Hex()
		return workoutResponse, nil
	}
	return dto.WorkoutResponse{}, errors.New("internal server error")

}

func (service *WorkoutService) DeleteWorkout(id string) error {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errors.New("invalid workout ID")
	}
	result, err := service.repository.DeleteWorkout(oid)

	if result.DeletedCount == 0 {
		return errors.New("workout not found")
	}
	return err
}

func (service *WorkoutService) UpdateWorkout(id string, workout dto.WorkoutUpdateRequest) (dto.WorkoutResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("invalid workout ID")
	}
	workoutModel := utils.ConvertWorkoutUpdateRequestToModel(workout)
	workoutModel.ID = oid
	_, err = service.repository.UpdateWorkoutDuration(workoutModel)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("workout not found")
	}
	updateModel, err := service.repository.GetWorkoutById(oid)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("internal server error")
	}
	return utils.ConvertWorkoutModelToResponse(updateModel), nil
}

func (service *WorkoutService) GetWorkout(filters dto.WorkoutSearchRequest) ([]dto.WorkoutResponse, error) {
	workouts, err := service.repository.GetWorkout(filters)
	if err != nil {
		return []dto.WorkoutResponse{}, errors.New("internal server error")
	}

	var workoutsResponse []dto.WorkoutResponse
	for _, workout := range workouts {
		workoutsResponse = append(workoutsResponse, utils.ConvertWorkoutModelToResponse(workout))
	}
	return workoutsResponse, nil
}

func (service *WorkoutService) GetWorkoutByUser(idUser string) ([]dto.WorkoutResponse, error) {
	oid, err := primitive.ObjectIDFromHex(idUser)
	if err != nil {
		return []dto.WorkoutResponse{}, errors.New("invalid user ID")
	}

	workouts, err := service.repository.GetWorkoutByUser(oid)
	if err != nil {
		return []dto.WorkoutResponse{}, errors.New("internal server error")
	}

	var workoutsResponse []dto.WorkoutResponse
	for _, workout := range workouts {
		workoutsResponse = append(workoutsResponse, utils.ConvertWorkoutModelToResponse(workout))
	}
	return workoutsResponse, nil
}

func (service *WorkoutService) GetWorkoutByRoutine(idRoutine string) ([]dto.WorkoutResponse, error) {
	oid, err := primitive.ObjectIDFromHex(idRoutine)
	if err != nil {
		return []dto.WorkoutResponse{}, errors.New("invalid user ID")
	}

	workouts, err := service.repository.GetWorkoutByRoutine(oid)
	if err != nil {
		return []dto.WorkoutResponse{}, errors.New("internal server error")
	}

	var workoutsResponse []dto.WorkoutResponse
	for _, workout := range workouts {
		workoutsResponse = append(workoutsResponse, utils.ConvertWorkoutModelToResponse(workout))
	}
	return workoutsResponse, nil
}

func (service *WorkoutService) GetWorkoutById(id string) (dto.WorkoutResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("invalid user ID")
	}

	workout, err := service.repository.GetWorkoutById(oid)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("internal server error")
	}

	return utils.ConvertWorkoutModelToResponse(workout), nil
}

func (service *WorkoutService) AddExerciseToWorkout(workoutID string, excercise dto.RoutineExerciseRequest) error {
	oid, err := primitive.ObjectIDFromHex(workoutID)
	if err != nil {
		return errors.New("invalid workout id")
	}

	eoid, err := primitive.ObjectIDFromHex(excercise.ExerciseID)
	if err != nil {
		return errors.New("invalid exercise id")
	}
	exerciseModel := utils.ConvertRoutineExerciseRequestToModel(excercise, eoid)

	err = service.repository.AddExerciseToWorkout(oid, exerciseModel)
	if err != nil {
		return errors.New("failed to add exercise to workout")
	}
	return nil
}

func (service *WorkoutService) UpdateExerciseInWorkout(workoutID, exerciseID string, exercise dto.RoutineExerciseRequest) error {
	rid, err := primitive.ObjectIDFromHex(workoutID)
	if err != nil {
		return errors.New("invalid routine id")
	}

	eid, err := primitive.ObjectIDFromHex(exerciseID)
	if err != nil {
		return errors.New("invalid exercise id")
	}

	exerciseModel := utils.ConvertRoutineExerciseRequestToModel(exercise, eid)

	err = service.repository.UpdateExerciseInWorkout(rid, eid, exerciseModel)
	if err != nil {
		return errors.New("failed to update exercise in routine")
	}
	return nil
}

func (service *WorkoutService) RemoveExerciseFromWorkout(workoutID, exerciseID string) error {
	rid, err := primitive.ObjectIDFromHex(workoutID)
	if err != nil {
		return errors.New("invalid routine id")
	}

	eid, err := primitive.ObjectIDFromHex(exerciseID)
	if err != nil {
		return errors.New("invalid exercise id")
	}

	err = service.repository.RemoveExerciseFromWorkout(rid, eid)
	if err != nil {
		return errors.New("failed to remove exercise from routine")
	}
	return nil
}

func (service *WorkoutService) FinishWorkout(idW string) (dto.WorkoutResponse, error) {
	oid, err := primitive.ObjectIDFromHex(idW)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("invalid workout ID")
	}
	model, err := service.repository.GetWorkoutById(oid)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("workout not found")
	}
	durationTime := time.Since(model.Date)
	durationMinutes := int(durationTime.Minutes() + 0.5)
	model.Duration = durationMinutes
	_, err = service.repository.UpdateWorkoutDuration(model)
	if err != nil {
		return dto.WorkoutResponse{}, errors.New("workout not found")
	}
	return utils.ConvertWorkoutModelToResponse(model), nil
}
