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

type ProfileRepositoryInterface interface {
	CreateProfile(profile model.Profile) (*mongo.InsertOneResult, error)
	DeleteProfile(id primitive.ObjectID) (*mongo.DeleteResult, error)
	UpdateProfile(profile model.Profile) (*mongo.UpdateResult, error)
	GetProfile(filters dto.ProfileSerchRequest) ([]model.Profile, error)
	GetProfileByID(id primitive.ObjectID) (model.Profile, error)
}

type ProfileRepository struct {
	db database.DB
}

func NewProfileRepository(db database.DB) *ProfileRepository {
	return &ProfileRepository{
		db: db,
	}
}

func (repository *ProfileRepository) CreateProfile(profile model.Profile) (*mongo.InsertOneResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("profiles")
	result, err := collection.InsertOne(context.TODO(), profile)
	return result, err
}

func (repository *ProfileRepository) DeleteProfile(id primitive.ObjectID) (*mongo.DeleteResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("profiles")
	filter := bson.M{"userId": id}
	result, err := collection.DeleteOne(context.TODO(), filter)
	return result, err
}

func (repository *ProfileRepository) UpdateProfile(profile model.Profile) (*mongo.UpdateResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("profiles")
	fechaActualizacion := time.Now()
	filter := bson.M{"userId": profile.UserID}
	update := bson.M{"$set": bson.M{
		"phone":           profile.Phone,
		"birthDate":       profile.BirthDate,
		"weight":          profile.Weight,
		"height":          profile.Height,
		"gender":          profile.Gender,
		"experienceLevel": profile.ExperienceLevel,
		"goal":            profile.Goal,
		"updatedAt":       fechaActualizacion,
	}}

	result, err := collection.UpdateOne(context.TODO(), filter, update)
	return result, err
}

func (repository *ProfileRepository) GetProfileByID(id primitive.ObjectID) (model.Profile, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("profiles")

	filter := bson.M{"userId": id}

	var profile model.Profile
	err := collection.FindOne(context.TODO(), filter).Decode(&profile)
	return profile, err
}

func (repository *ProfileRepository) GetProfile(filters dto.ProfileSerchRequest) ([]model.Profile, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("profiles")

	filtersMap := bson.M{}
	if filters.ExperienceLevel != "" {
		filtersMap["experienceLevel"] = bson.M{"$regex": filters.ExperienceLevel, "$options": "i"}
	}
	if filters.Gender != "" {
		filtersMap["gender"] = bson.M{"$regex": filters.Gender, "$options": "i"}
	}
	if filters.Goal != "" {
		filtersMap["goal"] = bson.M{"$regex": filters.Goal, "$options": "i"}
	}
	if filters.Phone != "" {
		filtersMap["phone"] = bson.M{"$regex": filters.Phone, "$options": "i"}
	}
	if !filters.BirthDateFrom.IsZero() || !filters.BirthDateTo.IsZero() {
		dateRange := bson.M{}
		if !filters.BirthDateFrom.IsZero() {
			dateRange["$gte"] = filters.BirthDateFrom
		}
		if !filters.BirthDateTo.IsZero() {
			dateRange["$lte"] = filters.BirthDateTo
		}
		filtersMap["birthDate"] = dateRange
	}
	if filters.WeightFrom != 0 || filters.WeightTo != 0 {
		weightRange := bson.M{}
		if filters.WeightFrom != 0 {
			weightRange["$gte"] = filters.WeightFrom
		}
		if filters.WeightTo != 0 {
			weightRange["$lte"] = filters.WeightTo
		}
		filtersMap["weight"] = weightRange
	}

	if filters.HeightFrom != 0 || filters.HeightTo != 0 {
		heightRange := bson.M{}
		if filters.HeightFrom != 0 {
			heightRange["$gte"] = filters.HeightFrom
		}
		if filters.HeightTo != 0 {
			heightRange["$lte"] = filters.HeightTo
		}
		filtersMap["height"] = heightRange
	}
	cursor, err := collection.Find(context.TODO(), filtersMap)
	if err != nil {
		return nil, err
	}

	defer cursor.Close(context.Background())
	var profiles []model.Profile
	for cursor.Next(context.Background()) {
		var profile model.Profile
		err := cursor.Decode(&profile)
		if err != nil {
			continue
		}
		profiles = append(profiles, profile)
	}
	return profiles, nil
}
