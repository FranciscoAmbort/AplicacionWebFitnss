package handlers

import (
	"gorilas-trabajo/backend/auth"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/services"
	"net/http"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type AuthHandler struct {
	service services.UserServiceInterface
}

func NewAuthHandler(service services.UserServiceInterface) *AuthHandler {
	return &AuthHandler{
		service: service,
	}
}

func (handler *AuthHandler) LogIn(c *gin.Context) {
	var req dto.LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	var request dto.UserSearchRequest
	request.Email = req.Email
	user, err := handler.service.GetUser(request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "user not found"})
		return
	}

	if !auth.CheckPasswordHash(req.Password, user[0].Password) {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
		return
	}
	oid, error := primitive.ObjectIDFromHex(user[0].ID)
	if error != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "internal server error"})

	}
	// Generar token
	token, err := auth.GenerateToken(oid, user[0].Email, user[0].Role)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error al generar el token"})
		return
	}

	c.JSON(http.StatusOK, dto.AuthResponse{
		Token: token,
		User:  user[0],
		Role:  user[0].Role,
	})
}

func (handler *AuthHandler) Register(c *gin.Context) {
	var request dto.UserRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	user, err := handler.service.CreateUser(request)

	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	oid, error := primitive.ObjectIDFromHex(user.ID)
	if error != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "internal server error"})

	}

	// Generar token
	token, err := auth.GenerateToken(oid, user.Email, user.Role)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Error al generar el token"})
		return
	}

	c.JSON(http.StatusOK, dto.AuthResponse{
		Token: token,
		User:  user,
		Role:  user.Role,
	})
}
