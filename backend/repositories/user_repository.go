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

type UserRepositoryInterface interface {
	CreateUser(user model.User) (*mongo.InsertOneResult, error)
	DeleteUser(id primitive.ObjectID) (*mongo.DeleteResult, error)
	UpdateUser(user model.User) (*mongo.UpdateResult, error)
	GetUser(filters dto.UserSearchRequest) ([]model.User, error)
	GetUserByID(id primitive.ObjectID) (model.User, error)
	UpdatePassword(password string, user model.User) (*mongo.UpdateResult, error)
}

type UserRepository struct {
	db database.DB
}

func NewUserRepository(db database.DB) *UserRepository {
	return &UserRepository{
		db: db,
	}
}

func (repository *UserRepository) CreateUser(user model.User) (*mongo.InsertOneResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("users")
	result, err := collection.InsertOne(context.TODO(), user)
	return result, err
}
func (repository *UserRepository) DeleteUser(id primitive.ObjectID) (*mongo.DeleteResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("users")
	filter := bson.M{"_id": id}
	result, err := collection.DeleteOne(context.TODO(), filter)
	return result, err
}

func (repository *UserRepository) UpdateUser(user model.User) (*mongo.UpdateResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("users")
	filter := bson.M{"_id": user.ID}
	update := bson.M{"$set": bson.M{
		"name":  user.Name,
		"email": user.Email,
		"dni":   user.Dni,
		"role":  user.Role,
	}}

	result, err := collection.UpdateOne(context.TODO(), filter, update)
	return result, err
}

func (repository *UserRepository) GetUserByID(id primitive.ObjectID) (model.User, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("users")

	filter := bson.M{"_id": id}

	var user model.User
	err := collection.FindOne(context.TODO(), filter).Decode(&user)
	return user, err
}

func (repository *UserRepository) GetUser(filters dto.UserSearchRequest) ([]model.User, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("users")

	filtersMap := bson.M{}
	if filters.Dni != "" {
		filtersMap["dni"] = bson.M{"$regex": filters.Dni, "$options": "i"}
	}
	if filters.Email != "" {
		filtersMap["email"] = bson.M{"$regex": filters.Email, "$options": "i"}
	}
	if filters.Name != "" {
		filtersMap["name"] = bson.M{"$regex": filters.Name, "$options": "i"}
	}
	if filters.Role != "" {
		filtersMap["role"] = bson.M{"$regex": filters.Role, "$options": "i"}
	}

	cursor, err := collection.Find(context.TODO(), filtersMap)
	if err != nil {
		return nil, err
	}

	defer cursor.Close(context.Background())
	var users []model.User
	for cursor.Next(context.Background()) {
		var user model.User
		err := cursor.Decode(&user)
		if err != nil {
			continue
		}
		users = append(users, user)
	}
	return users, nil
}

func (repository *UserRepository) UpdatePassword(password string, user model.User) (*mongo.UpdateResult, error) {
	collection := repository.db.GetClient().Database("gorilas").Collection("users")
	filter := bson.M{"_id": user.ID}
	update := bson.M{"$set": bson.M{
		"password": password,
	}}

	result, err := collection.UpdateOne(context.TODO(), filter, update)
	return result, err
}
