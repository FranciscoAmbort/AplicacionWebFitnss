package model

import "go.mongodb.org/mongo-driver/bson/primitive"

type Routine struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Name      string             `bson:"name" json:"name"`
	UserID    primitive.ObjectID `bson:"userId" json:"userId"`
	Exercises []RoutineExercise  `bson:"exercises" json:"exercises"`
}
