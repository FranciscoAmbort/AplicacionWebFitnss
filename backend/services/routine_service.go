package services

import (
	"errors"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"
	"gorilas-trabajo/backend/repositories"
	"gorilas-trabajo/backend/utils"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type RoutineServiceInterface interface {
	CreateRoutine(routine dto.RoutineRequest, idUser string) (dto.RoutineResponse, error)
	DeleteRoutine(id string) error
	UpdateRoutine(id string, routine dto.RoutineRequest) (dto.RoutineResponse, error)
	GetRoutineById(id string) (dto.RoutineResponse, error)
	GetRoutines(filters dto.RoutineSearchRequest) ([]dto.RoutineResponse, error)
	GetRoutinesByUser(id string) ([]dto.RoutineResponse, error)

	AddExerciseToRoutine(routineID string, exercise dto.RoutineExerciseRequest) error
	UpdateExerciseInRoutine(routineID, exerciseID string, exercise dto.RoutineExerciseRequest) error
	RemoveExerciseFromRoutine(routineID, exerciseID string) error
	DuplicateRoutine(routineID string) (dto.RoutineResponse, error)
}

type RoutineService struct {
	repository repositories.RoutineRepositoryInterface
}

func NewRoutineService(repository repositories.RoutineRepositoryInterface) *RoutineService {
	return &RoutineService{
		repository: repository,
	}
}

func (service *RoutineService) CreateRoutine(routine dto.RoutineRequest, idUser string) (dto.RoutineResponse, error) {
	if routine.Name == "" {
		return dto.RoutineResponse{}, errors.New("data entered incorrectly")
	}
	model := utils.ConvertRoutineRequestToModel(routine)
	oid, err := primitive.ObjectIDFromHex(idUser)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("invalid id")
	}

	model.UserID = oid
	routineCreated, err := service.repository.CreateRoutine(model)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("internal server error")
	}
	routineResponse := utils.ConvertRoutineModelToResponse(model)
	oid, ok := routineCreated.InsertedID.(primitive.ObjectID)
	if ok {
		routineResponse.ID = oid.Hex()
		return routineResponse, nil
	}
	return dto.RoutineResponse{}, errors.New("internal server error")
}

func (service *RoutineService) DeleteRoutine(id string) error {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errors.New("internal server error")
	}
	result, err := service.repository.DeleteRoutine(oid)
	if result.DeletedCount == 0 {
		return errors.New("routine not found")
	}
	return err
}

func (service *RoutineService) UpdateRoutine(id string, routine dto.RoutineRequest) (dto.RoutineResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("internal server error")
	}
	routineModel := utils.ConvertRoutineRequestToModel(routine)
	routineModel.ID = oid
	_, err = service.repository.UpdateRoutine(routineModel)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("routine not found")
	}
	routineResponse := utils.ConvertRoutineModelToResponse(routineModel)
	return routineResponse, nil
}

func (service *RoutineService) GetRoutineById(id string) (dto.RoutineResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("internal server error")
	}
	routineModel, err := service.repository.GetRoutineById(oid)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("routine not found")
	}
	routineResponse := utils.ConvertRoutineModelToResponse(routineModel)
	routineResponse.ID = oid.Hex()
	return routineResponse, nil
}

func (service *RoutineService) GetRoutines(filters dto.RoutineSearchRequest) ([]dto.RoutineResponse, error) {
	routines, err := service.repository.GetRoutines(filters)
	if err != nil {
		return []dto.RoutineResponse{}, errors.New("internal server error")
	}
	var routinesResponse []dto.RoutineResponse
	for _, routine := range routines {
		routineResponse := utils.ConvertRoutineModelToResponse(routine)
		routinesResponse = append(routinesResponse, routineResponse)
	}
	return routinesResponse, nil
}

func (service *RoutineService) GetRoutinesByUser(id string) ([]dto.RoutineResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return []dto.RoutineResponse{}, errors.New("internal server error")
	}
	routines, err := service.repository.GetRoutineByUser(oid)
	if err != nil {
		return []dto.RoutineResponse{}, errors.New("internal server error")
	}
	var routinesResponse []dto.RoutineResponse
	for _, routine := range routines {
		routineResponse := utils.ConvertRoutineModelToResponse(routine)
		routinesResponse = append(routinesResponse, routineResponse)
	}
	return routinesResponse, nil
}

func (service *RoutineService) AddExerciseToRoutine(routineID string, excercise dto.RoutineExerciseRequest) error {
	oid, err := primitive.ObjectIDFromHex(routineID)
	if err != nil {
		return errors.New("invalid routine id")
	}

	eoid, err := primitive.ObjectIDFromHex(excercise.ExerciseID)
	if err != nil {
		return errors.New("invalid exercise id")
	}
	excersieModel := utils.ConvertRoutineExerciseRequestToModel(excercise, eoid)
	err = service.repository.AddExerciseToRoutine(oid, excersieModel)
	if err != nil {
		return errors.New("failed to add exercise to routine")
	}
	return nil
}

func (service *RoutineService) UpdateExerciseInRoutine(routineID, exerciseID string, exercise dto.RoutineExerciseRequest) error {
	rid, err := primitive.ObjectIDFromHex(routineID)
	if err != nil {
		return errors.New("invalid routine id")
	}

	eid, err := primitive.ObjectIDFromHex(exerciseID)
	if err != nil {
		return errors.New("invalid exercise id")
	}

	exerciseModel := utils.ConvertRoutineExerciseRequestToModel(exercise, eid)

	err = service.repository.UpdateExerciseInRoutine(rid, eid, exerciseModel)
	if err != nil {
		return errors.New("failed to update exercise in routine")
	}
	return nil
}

func (service *RoutineService) RemoveExerciseFromRoutine(routineID, exerciseID string) error {
	rid, err := primitive.ObjectIDFromHex(routineID)
	if err != nil {
		return errors.New("invalid routine id")
	}

	eid, err := primitive.ObjectIDFromHex(exerciseID)
	if err != nil {
		return errors.New("invalid exercise id")
	}

	err = service.repository.RemoveExerciseFromRoutine(rid, eid)
	if err != nil {
		return errors.New("failed to remove exercise from routine")
	}
	return nil
}

func (service *RoutineService) DuplicateRoutine(routineID string) (dto.RoutineResponse, error) {
	rid, err := primitive.ObjectIDFromHex(routineID)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("invalid routine id")
	}

	routineModel, err := service.repository.GetRoutineById(rid)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("routine not found")
	}

	var duplicated model.Routine
	duplicated.Exercises = routineModel.Exercises
	duplicated.Name = routineModel.Name + "_Duplicated"
	duplicated.UserID = routineModel.UserID
	result, err := service.repository.CreateRoutine(duplicated)
	if err != nil {
		return dto.RoutineResponse{}, errors.New("internal server error")
	}
	duplicated.ID = result.InsertedID.(primitive.ObjectID)
	duplicatedResponse := utils.ConvertRoutineModelToResponse(duplicated)
	return duplicatedResponse, nil
}
