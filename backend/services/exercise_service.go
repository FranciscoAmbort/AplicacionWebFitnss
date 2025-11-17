package services

import (
	"errors"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/repositories"
	"gorilas-trabajo/backend/utils"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type ExerciseServiceInterface interface {
	CreateExercise(exercise dto.ExerciseRequest, idUser string) (dto.ExerciseResponse, error)
	DeleteExercise(id string) error
	UpdateExercise(id string, exercise dto.ExerciseRequest) (dto.ExerciseResponse, error)
	GetExerciseById(id string) (dto.ExerciseResponse, error)
	GetExercises(filters dto.ExerciseSearchRequest) ([]dto.ExerciseResponse, error)
	GetExercisesByUser(id string) ([]dto.ExerciseResponse, error)
}
type ExerciseService struct {
	repository repositories.ExerciseRepositoryInterface
}

func NewExerciseService(repository repositories.ExerciseRepositoryInterface) *ExerciseService {
	return &ExerciseService{
		repository: repository,
	}
}

func (service *ExerciseService) CreateExercise(exercise dto.ExerciseRequest, idUser string) (dto.ExerciseResponse, error) {
	if exercise.Name == "" || exercise.Description == "" || exercise.DifficultyLevel == "" || exercise.MuscleGroup == "" {
		return dto.ExerciseResponse{}, errors.New("data entered incorrectly")
	}
	model := utils.ConvertExerciseRequestToModel(exercise)
	oid, err := primitive.ObjectIDFromHex(idUser)
	if err != nil {
		return dto.ExerciseResponse{}, errors.New("invalid id")
	}
	model.CreatedByUserID = oid
	exerciseCreated, err := service.repository.CreateExercise(model)
	if err != nil {
		return dto.ExerciseResponse{}, errors.New("internal server error")
	}
	exerciseResponse := utils.ConvertExerciseModelToResponse(model)
	oid, ok := exerciseCreated.InsertedID.(primitive.ObjectID)
	if ok {
		exerciseResponse.ID = oid.Hex()
		return exerciseResponse, nil
	}
	return dto.ExerciseResponse{}, errors.New("internal server error")
}

func (service *ExerciseService) DeleteExercise(id string) error {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errors.New("internal server error")
	}
	result, err := service.repository.DeleteExercise(oid)
	if result.DeletedCount == 0 {
		return errors.New("exericise Not Found")
	}
	return err
}
func (service *ExerciseService) UpdateExercise(id string, exercise dto.ExerciseRequest) (dto.ExerciseResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.ExerciseResponse{}, errors.New("internal server error")
	}
	exerciseModel := utils.ConvertExerciseRequestToModel(exercise)
	exerciseModel.ID = oid
	_, err = service.repository.UpdateExercise(exerciseModel)
	if err != nil {
		return dto.ExerciseResponse{}, errors.New("exercise not found")
	}
	exerciseResponse := utils.ConvertExerciseModelToResponse(exerciseModel)
	return exerciseResponse, nil
}

func (service *ExerciseService) GetExerciseById(id string) (dto.ExerciseResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.ExerciseResponse{}, errors.New("internal server error")
	}
	exerciseModel, err := service.repository.GetExerciseById(oid)
	if err != nil {
		return dto.ExerciseResponse{}, errors.New("exercise not found")
	}
	exerciseResponse := utils.ConvertExerciseModelToResponse(exerciseModel)
	exerciseResponse.ID = oid.Hex()
	return exerciseResponse, nil
}
func (service *ExerciseService) GetExercises(filters dto.ExerciseSearchRequest) ([]dto.ExerciseResponse, error) {
	exercises, err := service.repository.GetExercises(filters)
	if err != nil {
		return []dto.ExerciseResponse{}, errors.New("internal server error")
	}
	var exercisesResponse []dto.ExerciseResponse
	for _, exercise := range exercises {
		exerciseResponse := utils.ConvertExerciseModelToResponse(exercise)
		exercisesResponse = append(exercisesResponse, exerciseResponse)
	}
	return exercisesResponse, nil
}

func (service *ExerciseService) GetExercisesByUser(id string) ([]dto.ExerciseResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return []dto.ExerciseResponse{}, errors.New("internal server error")
	}
	exercises, err := service.repository.GetExercisesByUser(oid)
	if err != nil {
		return []dto.ExerciseResponse{}, errors.New("internal server error")
	}
	var exercisesResponse []dto.ExerciseResponse
	for _, exercise := range exercises {
		exerciseResponse := utils.ConvertExerciseModelToResponse(exercise)
		exercisesResponse = append(exercisesResponse, exerciseResponse)
	}
	return exercisesResponse, nil
}
