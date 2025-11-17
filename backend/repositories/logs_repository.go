package repositories

import (
	"context"
	"gorilas-trabajo/backend/database"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type LogRepositoryInterface interface {
	SaveLog(log model.Log) error
	GetLogs(filter dto.LogSearchRequest) ([]model.Log, error)
}

type LogRepository struct {
	db database.DB
}

func NewLogRepository(db database.DB) *LogRepository {
	return &LogRepository{
		db: db,
	}
}

func (r *LogRepository) SaveLog(log model.Log) error {
	collection := r.db.GetClient().Database("gorilas").Collection("logs")
	_, err := collection.InsertOne(context.Background(), log)
	return err
}

func (r *LogRepository) GetLogs(filters dto.LogSearchRequest) ([]model.Log, error) {
	collection := r.db.GetClient().Database("gorilas").Collection("logs")

	filtersMap := bson.M{}
	if !filters.DateFrom.IsZero() || !filters.DateTo.IsZero() {
		dateRange := bson.M{}
		if !filters.DateFrom.IsZero() {
			dateRange["$gte"] = filters.DateFrom
		}
		if !filters.DateTo.IsZero() {
			dateRange["$lte"] = filters.DateTo.Add(23*time.Hour + 59*time.Minute) //Le agregamos un dia mas para que incluya los del mismo dia
		}
		filtersMap["timestamp"] = dateRange
	}
	//Devuelve ordenados del mas reciente al mas antiguo
	findOptions := options.Find()
	findOptions.SetSort(bson.D{{Key: "timestamp", Value: -1}})
	result, err := collection.Find(context.TODO(), filtersMap, findOptions)
	if err != nil {
		return []model.Log{}, err
	}

	defer result.Close(context.Background())
	var logs []model.Log
	for result.Next(context.Background()) {
		var log model.Log
		err := result.Decode(&log)
		if err != nil {
			return []model.Log{}, err

		}
		logs = append(logs, log)
	}
	return logs, nil
}
