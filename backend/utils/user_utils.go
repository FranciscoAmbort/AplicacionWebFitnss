package utils

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"
)

func ConvertModelToResponse(model model.User) dto.UserResponse {
	return dto.UserResponse{
		Name:     model.Name,
		ID:       model.ID.Hex(),
		Email:    model.Email,
		Dni:      model.Dni,
		Role:     model.Role,
		Password: model.Password,
	}
}

func ConvertRequestToModel(user dto.UserRequest) model.User {
	return model.User{
		Name:  user.Name,
		Email: user.Email,
		Dni:   user.Dni,
		Role:  user.Role,
	}
}
