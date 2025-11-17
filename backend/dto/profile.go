package dto

import (
	"time"
)

type ProfileRequest struct {
	Phone           string    `json:"phone" binding:"required"`
	BirthDate       time.Time `json:"birthDate" binding:"required"`
	Weight          float64   `json:"weight" binding:"required"`
	Height          float64   `json:"height" binding:"required"`
	Gender          string    `json:"gender" binding:"required"`
	ExperienceLevel string    `json:"experienceLevel" binding:"required"`
	Goal            string    `json:"goal" binding:"required"`
}

type ProfileResponse struct {
	ID              string    `json:"id"`
	UserID          string    `json:"userId"`
	Phone           string    `json:"phone"`
	BirthDate       time.Time `json:"birthDate"`
	Weight          float64   `json:"weight"`
	Height          float64   `json:"height"`
	Gender          string    `json:"gender"`
	ExperienceLevel string    `json:"experienceLevel"`
	Goal            string    `json:"goal"`
}

type ProfileSerchRequest struct {
	Phone           string    `json:"phone"`
	BirthDateFrom   time.Time `json:"birthDateFrom"`
	BirthDateTo     time.Time `json:"birthDateTo"`
	WeightFrom      float64   `json:"weightFrom"`
	WeightTo        float64   `json:"weightTo"`
	HeightFrom      float64   `json:"heightFrom"`
	HeightTo        float64   `json:"heightTo"`
	Gender          string    `json:"gender"`
	ExperienceLevel string    `json:"experienceLevel"`
	Goal            string    `json:"goal"`
}
