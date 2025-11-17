package repositories

import (
	"context"
	"gorilas-trabajo/backend/database"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

type MetricsRepositoryInterface interface {
	GetTop3RoutinesByUser(userID primitive.ObjectID) ([]bson.M, error)
	GetWeeklyWorkoutFrequencyByUser(userID primitive.ObjectID, year int) ([]bson.M, error)
	GetMonthlyWorkoutFrequencyByUser(userID primitive.ObjectID, monthsBack int) ([]bson.M, error)
	GetTotalProfiles() (int64, error)
	GetMostPopularRoutines() ([]bson.M, error)
	GetMostPopularExercises() ([]bson.M, error)
}

type MetricsRepository struct {
	db database.DB
}

func NewMetricsRepository(db database.DB) *MetricsRepository {
	return &MetricsRepository{
		db: db,
	}
}

func (repository *MetricsRepository) GetTop3RoutinesByUser(userID primitive.ObjectID) ([]bson.M, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")

	// Para verificar que no cuente los entrenamientos libres como rutinas mas utilizadas
	zeroID, _ := primitive.ObjectIDFromHex("000000000000000000000000")

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			"userId":    userID,
			"routineId": bson.M{"$ne": zeroID},
		}}},
		{{Key: "$group", Value: bson.M{
			"_id":        "$routineId",
			"usageCount": bson.M{"$sum": 1},
		}}},
		{{Key: "$sort", Value: bson.M{"usageCount": -1}}},
		{{Key: "$limit", Value: 3}},
	}

	cursor, err := collection.Aggregate(context.TODO(), pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(context.TODO())

	var results []bson.M
	if err := cursor.All(context.TODO(), &results); err != nil {
		return nil, err
	}

	return results, nil
}

func (repository *MetricsRepository) GetWeeklyWorkoutFrequencyByUser(userID primitive.ObjectID, year int) ([]bson.M, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")

	startOfYear := time.Date(year, 1, 1, 0, 0, 0, 0, time.UTC)
	endOfYear := time.Date(year+1, 1, 1, 0, 0, 0, 0, time.UTC)

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			"userId": userID,
			"date": bson.M{
				"$gte": startOfYear,
				"$lt":  endOfYear,
			},
		}}},
		{{Key: "$group", Value: bson.M{
			"_id": bson.M{
				"year": bson.M{"$isoWeekYear": "$date"},
				"week": bson.M{"$isoWeek": "$date"},
			},
			"totalWorkouts": bson.M{"$sum": 1},
		}}},
		{{Key: "$sort", Value: bson.M{
			"_id.year": 1,
			"_id.week": 1,
		}}},
	}

	cursor, err := collection.Aggregate(context.TODO(), pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(context.TODO())

	var results []bson.M
	if err := cursor.All(context.TODO(), &results); err != nil {
		return nil, err
	}

	return results, nil
}

func (repository *MetricsRepository) GetMonthlyWorkoutFrequencyByUser(userID primitive.ObjectID, monthsBack int) ([]bson.M, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")

	// Fecha de inicio (por ejemplo, últimos 6 meses)
	startDate := time.Now().AddDate(0, -monthsBack, 0)

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			"userId": userID,
			"date": bson.M{
				"$gte": startDate,
				"$lte": time.Now(),
			},
		}}},
		{{Key: "$group", Value: bson.M{
			"_id": bson.M{
				"year":  bson.M{"$year": "$date"},
				"month": bson.M{"$month": "$date"},
			},
			"totalWorkouts": bson.M{"$sum": 1},
		}}},
		{{Key: "$sort", Value: bson.M{
			"_id.year":  1,
			"_id.month": 1,
		}}},
	}

	cursor, err := collection.Aggregate(context.TODO(), pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(context.TODO())

	var results []bson.M
	if err := cursor.All(context.TODO(), &results); err != nil {
		return nil, err
	}

	return results, nil
}

func (repository *MetricsRepository) GetTotalProfiles() (int64, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("profiles")
	return collection.CountDocuments(context.TODO(), bson.M{})
}

func (repository *MetricsRepository) GetMostPopularRoutines() ([]bson.M, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")

	zeroID, _ := primitive.ObjectIDFromHex("000000000000000000000000")

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			// excluimos los entrenamientos libres
			"routineId": bson.M{"$ne": zeroID},
		}}},
		{{Key: "$group", Value: bson.M{
			"_id":        "$routineId",
			"usageCount": bson.M{"$sum": 1},
		}}}, // agrupa por rutina
		{{Key: "$sort", Value: bson.M{"usageCount": -1}}},
		{{Key: "$limit", Value: 3}},
	}

	cursor, err := collection.Aggregate(context.TODO(), pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(context.TODO())

	var results []bson.M
	if err := cursor.All(context.TODO(), &results); err != nil {
		return nil, err
	}

	return results, nil
}

func (repository *MetricsRepository) GetMostPopularExercises() ([]bson.M, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("workouts")

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			// aseguramos que existan ejercicios en el entrenamiento
			"exercises.0": bson.M{"$exists": true},
		}}},
		{{Key: "$unwind", Value: "$exercises"}}, // desarma el array de ejercicios
		{{Key: "$group", Value: bson.M{
			"_id":        "$exercises.exerciseId",
			"usageCount": bson.M{"$sum": 1},
		}}}, // agrupa por ejercicio
		{{Key: "$sort", Value: bson.M{"usageCount": -1}}},
		{{Key: "$limit", Value: 3}},
	}

	cursor, err := collection.Aggregate(context.TODO(), pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(context.TODO())

	var results []bson.M
	if err := cursor.All(context.TODO(), &results); err != nil {
		return nil, err
	}

	return results, nil
}
