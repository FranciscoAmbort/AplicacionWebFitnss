package utils

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"
)

func ConvertProfileModelToResponse(model model.Profile) dto.ProfileResponse {
	return dto.ProfileResponse{
		Phone:           model.Phone,
		Height:          model.Height,
		Weight:          model.Weight,
		BirthDate:       model.BirthDate,
		ExperienceLevel: model.ExperienceLevel,
		Gender:          model.Gender,
		Goal:            model.Goal,
		ID:              model.ID.Hex(),
		UserID:          model.UserID.Hex(),
	}
}

func ConvertProfileRequestToModel(profile dto.ProfileRequest) model.Profile {
	return model.Profile{
		Phone:           profile.Phone,
		Height:          profile.Height,
		Weight:          profile.Weight,
		BirthDate:       profile.BirthDate,
		ExperienceLevel: profile.ExperienceLevel,
		Gender:          profile.Gender,
		Goal:            profile.Goal,
	}
}
