package model

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type Workout struct {
	ID        primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	UserID    primitive.ObjectID `bson:"userId" json:"userId"`
	RoutineID primitive.ObjectID `bson:"routineId" json:"routineId"`
	Exercises []RoutineExercise  `bson:"exercises" json:"exercises"`
	Date      time.Time          `bson:"date" json:"date"`
	Duration  int                `bson:"duration" json:"duration"`
}
