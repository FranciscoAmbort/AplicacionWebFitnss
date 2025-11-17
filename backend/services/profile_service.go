package services

import (
	"errors"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/repositories"
	"gorilas-trabajo/backend/utils"
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type ProfileServiceInterface interface {
	CreateProfile(profile dto.ProfileRequest, id string) (dto.ProfileResponse, error)
	DeleteProfile(id string) error
	UpdateProfile(id string, profile dto.ProfileRequest) (dto.ProfileResponse, error)
	GetProfile(filters dto.ProfileSerchRequest) ([]dto.ProfileResponse, error)
	GetProfileByID(id string) (dto.ProfileResponse, error)
}

type ProfileService struct {
	repository repositories.ProfileRepositoryInterface
}

func NewProfileService(repository repositories.ProfileRepositoryInterface) *ProfileService {
	return &ProfileService{
		repository: repository,
	}
}

func (service *ProfileService) CreateProfile(profile dto.ProfileRequest, id string) (dto.ProfileResponse, error) {

	if profile.ExperienceLevel == "" || profile.Gender == "" || profile.Goal == "" || profile.Phone == "" || profile.Height <= 0 || profile.Weight <= 0 {
		return dto.ProfileResponse{}, errors.New("data entered incorrectly")
	}

	if profile.BirthDate.IsZero() || profile.BirthDate.After(time.Now()) {
		return dto.ProfileResponse{}, errors.New("invalid birth date")
	}

	profileModel := utils.ConvertProfileRequestToModel(profile)

	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.ProfileResponse{}, errors.New("invalid user ID") //"invalid user ID",Técnicamente el error es "invalid user ID format", no un error del servidor.
	}

	_, err = service.repository.GetProfileByID(oid)
	if err == nil { //si el err es nil, siginfica que ya hay un profil creado
		return dto.ProfileResponse{}, errors.New("profile already exists for this user")
	}

	profileModel.UserID = oid
	profileModel.CreatedAt = time.Now()

	profileCreated, err := service.repository.CreateProfile(profileModel)
	if err != nil {
		return dto.ProfileResponse{}, errors.New("could not create profile")
	}

	profileReponse := utils.ConvertProfileModelToResponse(profileModel)
	oid, ok := profileCreated.InsertedID.(primitive.ObjectID)
	if ok {
		profileReponse.ID = oid.Hex()
		return profileReponse, nil
	}
	return dto.ProfileResponse{}, errors.New("internal server error")
}

func (service *ProfileService) DeleteProfile(id string) error {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return errors.New("invalid user ID")
	}
	result, err := service.repository.DeleteProfile((oid))
	if result.DeletedCount == 0 {
		return errors.New("profile not found")
	}
	return err
}

func (service *ProfileService) UpdateProfile(id string, profile dto.ProfileRequest) (dto.ProfileResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.ProfileResponse{}, errors.New("invalid user ID")
	}
	profileModel := utils.ConvertProfileRequestToModel(profile)
	profileModel.UserID = oid
	_, err = service.repository.UpdateProfile(profileModel)
	if err != nil {
		return dto.ProfileResponse{}, errors.New("profile not found")
	}
	updatedProfile, err := service.repository.GetProfileByID(oid)
	if err != nil {
		return dto.ProfileResponse{}, errors.New("internal server error")
	}
	profileResponse := utils.ConvertProfileModelToResponse(updatedProfile)
	return profileResponse, nil
}

func (service *ProfileService) GetProfile(filters dto.ProfileSerchRequest) ([]dto.ProfileResponse, error) {
	profiles, err := service.repository.GetProfile(filters)
	if err != nil {
		return []dto.ProfileResponse{}, errors.New("internal server error")
	}

	var profilesResponse []dto.ProfileResponse

	for _, profile := range profiles {
		profileResponse := utils.ConvertProfileModelToResponse(profile)
		profilesResponse = append(profilesResponse, profileResponse)
	}

	return profilesResponse, nil

}

func (service *ProfileService) GetProfileByID(id string) (dto.ProfileResponse, error) {
	oid, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return dto.ProfileResponse{}, errors.New("invalid profile ID")
	}
	profileModel, err := service.repository.GetProfileByID(oid)
	if err != nil {
		return dto.ProfileResponse{}, errors.New("profile not found")
	}
	profileResponse := utils.ConvertProfileModelToResponse(profileModel)
	profileResponse.UserID = oid.Hex()
	return profileResponse, nil
}
