package repositories

import (
	"context"
	"gorilas-trabajo/backend/database"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

type WorkoutRepositoryInterface interface {
	CreateWorkout(workout model.Workout) (*mongo.InsertOneResult, error)
	DeleteWorkout(id primitive.ObjectID) (*mongo.DeleteResult, error)
	UpdateWorkoutDuration(workout model.Workout) (*mongo.UpdateResult, error)
	GetWorkout(filters dto.WorkoutSearchRequest) ([]model.Workout, error)
	GetWorkoutById(id primitive.ObjectID) (model.Workout, error)
	GetWorkoutByUser(idUser primitive.ObjectID) ([]model.Workout, error)
	GetWorkoutByRoutine(idRoutine primitive.ObjectID) ([]model.Workout, error)
	AddExerciseToWorkout(workoutID primitive.ObjectID, exercise model.RoutineExercise) error
	UpdateExerciseInWorkout(workoutID, exerciseID primitive.ObjectID, exercise model.RoutineExercise) error
	RemoveExerciseFromWorkout(workoutID, exerciseID primitive.ObjectID) error
}

type WorkoutRepository struct {
	db database.DB
}

func NewWorkoutRepository(db database.DB) *WorkoutRepository {
	return &WorkoutRepository{
		db: db,
	}
}

func (repository *WorkoutRepository) CreateWorkout(workout model.Workout) (*mongo.InsertOneResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	result, err := collection.InsertOne(context.TODO(), workout)
	return result, err
}

func (repository *WorkoutRepository) DeleteWorkout(id primitive.ObjectID) (*mongo.DeleteResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filter := bson.M{"_id": id}
	result, err := collection.DeleteOne(context.TODO(), filter)
	return result, err
}
func (repository *WorkoutRepository) UpdateWorkoutDuration(workout model.Workout) (*mongo.UpdateResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filter := bson.M{"_id": workout.ID}
	update := bson.M{"$set": bson.M{
		"duration": workout.Duration,
	}}
	result, err := collection.UpdateOne(context.TODO(), filter, update)
	return result, err
}
func (repository *WorkoutRepository) GetWorkout(filters dto.WorkoutSearchRequest) ([]model.Workout, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filtersMap := bson.M{}
	if !filters.DateFrom.IsZero() || !filters.DateTo.IsZero() {
		dateRange := bson.M{}
		if !filters.DateFrom.IsZero() {
			dateRange["$gte"] = filters.DateFrom
		}
		if !filters.DateTo.IsZero() {
			dateRange["$lte"] = time.Date(filters.DateTo.Year(), filters.DateTo.Month(), filters.DateTo.Day(), 23, 59, 59, 0, filters.DateTo.Location())
		}
		filtersMap["date"] = dateRange
	}

	if filters.DurationFrom != 0 || filters.DurationTo != 0 {
		durationRange := bson.M{}
		if filters.DurationFrom != 0 {
			durationRange["$gte"] = filters.DurationFrom
		}
		if filters.DurationTo != 0 {
			durationRange["$lte"] = filters.DurationTo
		}
		filtersMap["date"] = durationRange
	}

	result, err := collection.Find(context.TODO(), filtersMap)
	if err != nil {
		return []model.Workout{}, err
	}

	defer result.Close(context.Background())
	var workouts []model.Workout
	for result.Next(context.Background()) {
		var workout model.Workout
		err := result.Decode(&workout)
		if err != nil {
			return []model.Workout{}, err

		}
		workouts = append(workouts, workout)
	}
	return workouts, nil
}

func (repository *WorkoutRepository) GetWorkoutById(id primitive.ObjectID) (model.Workout, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filter := bson.M{"_id": id}
	var workout model.Workout
	err := collection.FindOne(context.TODO(), filter).Decode(&workout)
	return workout, err
}

func (repository *WorkoutRepository) GetWorkoutByUser(idUser primitive.ObjectID) ([]model.Workout, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filters := bson.M{"userId": idUser}
	result, err := collection.Find(context.TODO(), filters)
	if err != nil {
		return []model.Workout{}, err
	}
	defer result.Close(context.Background())
	var workouts []model.Workout
	for result.Next(context.Background()) {
		var workout model.Workout
		err := result.Decode(&workout)
		if err != nil {
			return []model.Workout{}, err
		}
		workouts = append(workouts, workout)
	}
	return workouts, nil
}

func (repository *WorkoutRepository) GetWorkoutByRoutine(idRoutine primitive.ObjectID) ([]model.Workout, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filters := bson.M{"routineId": idRoutine}
	result, err := collection.Find(context.TODO(), filters)
	if err != nil {
		return []model.Workout{}, err
	}
	defer result.Close(context.Background())
	var workouts []model.Workout
	for result.Next(context.Background()) {
		var workout model.Workout
		err := result.Decode(&workout)
		if err != nil {
			return []model.Workout{}, err
		}
		workouts = append(workouts, workout)
	}
	return workouts, nil
}

func (repository *WorkoutRepository) AddExerciseToWorkout(workoutID primitive.ObjectID, exercise model.RoutineExercise) error {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filter := bson.M{"_id": workoutID}
	update := bson.M{"$push": bson.M{"exercises": exercise}}

	_, err := collection.UpdateOne(context.TODO(), filter, update)

	return err
}

func (repository *WorkoutRepository) UpdateExerciseInWorkout(workoutID, exerciseID primitive.ObjectID, updated model.RoutineExercise) error {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filter := bson.M{
		"_id":                  workoutID,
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

func (repository *WorkoutRepository) RemoveExerciseFromWorkout(workoutID, exerciseID primitive.ObjectID) error {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")
	filter := bson.M{"_id": workoutID}
	update := bson.M{
		"$pull": bson.M{
			"exercises": bson.M{"exerciseId": exerciseID},
		},
	}

	_, err := collection.UpdateOne(context.TODO(), filter, update)
	return err
}
