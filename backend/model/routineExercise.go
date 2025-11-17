package model

import "go.mongodb.org/mongo-driver/bson/primitive"

type RoutineExercise struct {
	ID          primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	ExerciseID  primitive.ObjectID `bson:"exerciseId" json:"exerciseId"`
	Weight      float64            `bson:"weight" json:"weight"`
	Sets        int                `bson:"sets" json:"sets"`
	Repetitions int                `bson:"repetitions" json:"repetitions"`
}
