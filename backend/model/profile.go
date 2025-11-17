package model

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type Profile struct {
	ID              primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	UserID          primitive.ObjectID `bson:"userId" json:"userId"`
	Phone           string             `bson:"phone" json:"phone"`
	BirthDate       time.Time          `bson:"birthDate" json:"birthDate"`
	Weight          float64            `bson:"weight" json:"weight"`
	Height          float64            `bson:"height" json:"height"`
	Gender          string             `bson:"gender" json:"gender"`
	ExperienceLevel string             `bson:"experienceLevel" json:"experienceLevel"`
	Goal            string             `bson:"goal" json:"goal"`
	CreatedAt       time.Time          `bson:"createdAt" json:"createdAt"`
	UpdatedAt       time.Time          `bson:"updatedAt" json:"updatedAt"`
}
