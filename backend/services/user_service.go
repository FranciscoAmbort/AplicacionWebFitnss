package services

import (
	"errors"
	"gorilas-trabajo/backend/auth"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/repositories"
	"gorilas-trabajo/backend/utils"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type UserServiceInterface interface {
	CreateUser(user dto.UserRequest) (dto.UserResponse, error)
	DeleteUser(id string) error
	UpdateUser(id string, user dto.UserRequest) (dto.UserResponse, error)
	GetUser(filters dto.UserSearchRequest) ([]dto.UserResponse, error)
	GetUserByID(id string) (dto.UserResponse, error)
	UpdatePassword(password string, id string) (dto.UserResponse, error)
}

type UserService struct {
	repository repositories.UserRepositoryInterface
}

func NewUserService(repository repositories.UserRepositoryInterface) *UserService {
	return &UserService{
		repository: repository,
	}
}

func (service *UserService) CreateUser(user dto.UserRequest) (dto.UserResponse, error) {
	userModel := utils.ConvertRequestToModel(user)

	if !auth.ValidatePassword(user.Password) {
		return dto.UserResponse{}, errors.New("password does not meet the security requirements")
	}
	var filter dto.UserSearchRequest
	filter.Dni = user.Dni
	filter.Email = user.Email
	users, err := service.repository.GetUser(filter)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}

	if len(users) > 0 {
		return dto.UserResponse{}, errors.New("a user with this DNI or Email already exists")
	}
	passwordHash, err := auth.HashPassword(user.Password)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}
	userModel.Password = passwordHash
	userCreated, err := service.repository.CreateUser(userModel)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}
	userResponse := utils.ConvertModelToResponse(userModel)
	oid, ok := userCreated.InsertedID.(primitive.ObjectID)
	if ok {
		userResponse.ID = oid.Hex()
		return userResponse, nil
	}
	return dto.UserResponse{}, errors.New("internal server error")
}

func (service *UserService) DeleteUser(id string) error {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errors.New("internal server error")
	}
	result, err := service.repository.DeleteUser(oid)
	if result.DeletedCount == 0 {
		return errors.New("user not found")
	}
	return err
}

func (service *UserService) UpdateUser(id string, user dto.UserRequest) (dto.UserResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}
	userModel := utils.ConvertRequestToModel(user)
	userModel.ID = oid
	_, err = service.repository.UpdateUser(userModel)
	if err != nil {
		return dto.UserResponse{}, errors.New("user not found")
	}
	userResponse := utils.ConvertModelToResponse(userModel)
	return userResponse, nil
}

func (service *UserService) GetUser(filters dto.UserSearchRequest) ([]dto.UserResponse, error) {
	users, err := service.repository.GetUser(filters)
	if err != nil {
		return []dto.UserResponse{}, errors.New("internal server error")
	}

	var usersResponse []dto.UserResponse

	for _, user := range users {
		userResponse := utils.ConvertModelToResponse(user)
		usersResponse = append(usersResponse, userResponse)
	}
	return usersResponse, nil
}

func (service *UserService) GetUserByID(id string) (dto.UserResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}
	userModel, err := service.repository.GetUserByID(oid)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}
	userResponse := utils.ConvertModelToResponse(userModel)
	userResponse.ID = oid.Hex()
	return userResponse, nil
}

func (service *UserService) UpdatePassword(password string, id string) (dto.UserResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}
	userModel, err := service.repository.GetUserByID(oid)
	if err != nil {
		return dto.UserResponse{}, errors.New("user not found")
	}
	if !auth.ValidatePassword(password) {
		return dto.UserResponse{}, errors.New("password does not meet the security requirements")
	}
	if auth.CheckPasswordHash(password, userModel.Password) {
		return dto.UserResponse{}, errors.New("the new password cannot be the same as the current one") //Si es true, esta tratando de cambiar la contraseña por la misma que estaba guardada
	}
	password, err = auth.HashPassword(password)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}
	_, err = service.repository.UpdatePassword(password, userModel)
	if err != nil {
		return dto.UserResponse{}, errors.New("internal server error")
	}
	return utils.ConvertModelToResponse(userModel), nil
}
