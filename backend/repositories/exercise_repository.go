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

type ExerciseRepositoryInterface interface {
	CreateExercise(exercise model.Exercise) (*mongo.InsertOneResult, error)
	DeleteExercise(id primitive.ObjectID) (*mongo.DeleteResult, error)
	UpdateExercise(exercise model.Exercise) (*mongo.UpdateResult, error)
	GetExercises(filters dto.ExerciseSearchRequest) ([]model.Exercise, error)
	GetExerciseById(id primitive.ObjectID) (model.Exercise, error)
	GetExercisesByUser(id primitive.ObjectID) ([]model.Exercise, error)
}
type ExerciseRepository struct {
	db database.DB
}

func NewExerciseRepository(db database.DB) *ExerciseRepository {
	return &ExerciseRepository{
		db: db,
	}
}

func (repository ExerciseRepository) CreateExercise(exercise model.Exercise) (*mongo.InsertOneResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("exercises")
	result, err := collection.InsertOne(context.TODO(), exercise)
	return result, err
}

func (repository ExerciseRepository) DeleteExercise(id primitive.ObjectID) (*mongo.DeleteResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("exercises")
	filter := bson.M{"_id": id}
	result, err := collection.DeleteOne(context.TODO(), filter)
	return result, err
}
func (repository ExerciseRepository) UpdateExercise(exercise model.Exercise) (*mongo.UpdateResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("exercises")
	filter := bson.M{"_id": exercise.ID}
	update := bson.M{
		"$set": bson.M{
			"name":            exercise.Name,
			"description":     exercise.Description,
			"muscleGroup":     exercise.MuscleGroup,
			"difficultyLevel": exercise.DifficultyLevel,
			"category":        exercise.Category,
			"instructions":    exercise.Description,
			"demoImage":       exercise.DemoImage,
		}}
	result, err := collection.UpdateOne(context.TODO(), filter, update)
	return result, err
}
func (repository ExerciseRepository) GetExercises(filters dto.ExerciseSearchRequest) ([]model.Exercise, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("exercises")

	filtersMap := bson.M{}
	if filters.Name != "" {
		filtersMap["name"] = bson.M{"$regex": filters.Name, "$options": "i"}
	}
	if filters.Category != "" {
		filtersMap["category"] = bson.M{"$regex": filters.Category, "$options": "i"}
	}
	if filters.DifficultyLevel != "" {
		filtersMap["difficultyLevel"] = bson.M{"$regex": filters.DifficultyLevel, "$options": "i"}
	}
	if filters.MuscleGroup != "" {
		filtersMap["muscleGroup"] = bson.M{"$regex": filters.MuscleGroup, "$options": "i"}
	}

	cursor, err := collection.Find(context.TODO(), filtersMap)
	if err != nil {
		return nil, err
	}

	defer cursor.Close(context.Background())
	var exercises []model.Exercise
	for cursor.Next(context.Background()) {
		var exercise model.Exercise
		err := cursor.Decode(&exercise)
		if err != nil {
			continue
		}
		exercises = append(exercises, exercise)
	}
	return exercises, nil
}
func (repository ExerciseRepository) GetExerciseById(id primitive.ObjectID) (model.Exercise, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("exercises")
	filter := bson.M{"_id": id}
	var exercise model.Exercise
	err := collection.FindOne(context.TODO(), filter).Decode(&exercise)
	return exercise, err
}
func (repository ExerciseRepository) GetExercisesByUser(id primitive.ObjectID) ([]model.Exercise, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("exercises")
	filter := bson.M{"createdByUserId": id}
	cursor, err := collection.Find(context.TODO(), filter)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(context.Background())
	var exercises []model.Exercise
	for cursor.Next(context.Background()) {
		var exercise model.Exercise
		err := cursor.Decode(&exercise)
		if err != nil {
			continue
		}
		exercises = append(exercises, exercise)
	}
	return exercises, nil
}
