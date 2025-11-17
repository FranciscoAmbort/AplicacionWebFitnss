package repositories

import (
	"context"
	"gorilas-trabajo/backend/database"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

type RoutineRepositoryInterface interface {
	CreateRoutine(routine model.Routine) (*mongo.InsertOneResult, error)
	DeleteRoutine(id primitive.ObjectID) (*mongo.DeleteResult, error)
	UpdateRoutine(routine model.Routine) (*mongo.UpdateResult, error)
	GetRoutines(filters dto.RoutineSearchRequest) ([]model.Routine, error)
	GetRoutineById(id primitive.ObjectID) (model.Routine, error)
	GetRoutineByUser(id primitive.ObjectID) ([]model.Routine, error)
	AddExerciseToRoutine(routineID primitive.ObjectID, exercise model.RoutineExercise) error
	UpdateExerciseInRoutine(routineID, exerciseID primitive.ObjectID, updated model.RoutineExercise) error
	RemoveExerciseFromRoutine(routineID, exerciseID primitive.ObjectID) error
}

type RoutineRespositroy struct {
	db database.DB
}

func NewRoutineRepository(db database.DB) *RoutineRespositroy {
	return &RoutineRespositroy{
		db: db,
	}
}

func (repository *RoutineRespositroy) CreateRoutine(routine model.Routine) (*mongo.InsertOneResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")
	result, err := collection.InsertOne(context.TODO(), routine)
	return result, err
}

func (repository *RoutineRespositroy) DeleteRoutine(id primitive.ObjectID) (*mongo.DeleteResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")
	filter := bson.M{"_id": id}
	result, err := collection.DeleteOne(context.TODO(), filter)
	return result, err
}

func (repository *RoutineRespositroy) UpdateRoutine(routine model.Routine) (*mongo.UpdateResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")
	filter := bson.M{"_id": routine.ID}
	update := bson.M{
		"$set": bson.M{
			"name":      routine.Name,
			"exercises": routine.Exercises,
		}}
	result, err := collection.UpdateOne(context.TODO(), filter, update)
	return result, err
}

func (repository *RoutineRespositroy) GetRoutines(filters dto.RoutineSearchRequest) ([]model.Routine, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")

	filtersMap := bson.M{}
	if filters.Name != "" {
		filtersMap["name"] = bson.M{"$regex": filters.Name, "$options": "i"}
	}

	cursor, err := collection.Find(context.TODO(), filtersMap)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(context.Background())
	var routines []model.Routine
	for cursor.Next(context.Background()) {
		var routine model.Routine
		err := cursor.Decode((&routine))
		if err != nil {
			continue
		}
		routines = append(routines, routine)
	}
	return routines, nil
}

func (repository *RoutineRespositroy) GetRoutineById(id primitive.ObjectID) (model.Routine, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")
	filter := bson.M{"_id": id}
	var routine model.Routine
	err := collection.FindOne(context.TODO(), filter).Decode(&routine)
	return routine, err
}

func (repository *RoutineRespositroy) GetRoutineByUser(id primitive.ObjectID) ([]model.Routine, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")
	filter := bson.M{"userId": id}
	cursor, err := collection.Find(context.TODO(), filter)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(context.Background())
	var routines []model.Routine
	for cursor.Next(context.Background()) {
		var routine model.Routine
		err := cursor.Decode(&routine)
		if err != nil {
			continue
		}
		routines = append(routines, routine)
	}
	return routines, nil
}

func (repository *RoutineRespositroy) AddExerciseToRoutine(routineID primitive.ObjectID, exercise model.RoutineExercise) error {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")
	filter := bson.M{"_id": routineID}
	update := bson.M{"$push": bson.M{"exercises": exercise}}

	_, err := collection.UpdateOne(context.TODO(), filter, update)

	return err
}

func (repository *RoutineRespositroy) UpdateExerciseInRoutine(routineID, exerciseID primitive.ObjectID, updated model.RoutineExercise) error {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")
	filter := bson.M{
		"_id":                  routineID,
		"exercises.exerciseId": exerciseID,
	}

	update := bson.M{
		"$set": bson.M{
			"exercises.$.weight":      updated.Weight,
			"exercises.$.sets":        updated.Sets,
			"exercises.$.repetitions": updated.Repetitions,
		},
	}

	_, err := collection.UpdateOne(context.TODO(), filter, update)
	return err
}

func (repository *RoutineRespositroy) RemoveExerciseFromRoutine(routineID, exerciseID primitive.ObjectID) error {
	collection := repository.db.GetClient().Database("gorilas").Collection("routines")
	filter := bson.M{"_id": routineID}
	update := bson.M{
		"$pull": bson.M{
			"exercises": bson.M{"exerciseId": exerciseID},
		},
	}

	_, err := collection.UpdateOne(context.TODO(), filter, update)
	return err
}
