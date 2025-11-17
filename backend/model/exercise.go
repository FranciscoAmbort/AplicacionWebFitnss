package model

import "go.mongodb.org/mongo-driver/bson/primitive"

type Exercise struct {
	ID              primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Name            string             `bson:"name" json:"name"`
	Description     string             `bson:"description" json:"description"`
	Category        string             `bson:"category" json:"category"`
	MuscleGroup     string             `bson:"muscleGroup" json:"muscleGroup"`
	DifficultyLevel string             `bson:"difficultyLevel" json:"difficultyLevel"`
	DemoImage       string             `bson:"demoImage" json:"demoImage"`
	Instructions    string             `bson:"instructions" json:"instructions"`
	CreatedByUserID primitive.ObjectID `bson:"createdByUserId" json:"createdByUserId"`
}
