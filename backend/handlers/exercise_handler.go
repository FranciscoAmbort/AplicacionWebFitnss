package handlers

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/services"
	"net/http"

	"github.com/gin-gonic/gin"
)

type ExerciseHandler struct {
	service services.ExerciseServiceInterface
}

func NewExerciseHandler(service services.ExerciseServiceInterface) *ExerciseHandler {
	return &ExerciseHandler{
		service: service,
	}
}

func (handler *ExerciseHandler) CreateExercise(c *gin.Context) {
	userID, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User unauthorized"})
		return
	}
	userIdStr, ok := userID.(string)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Invalid user id type"})
		return
	}

	var request dto.ExerciseRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	exercise, err := handler.service.CreateExercise(request, userIdStr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, exercise)
}
func (handler *ExerciseHandler) UpdateExercise(c *gin.Context) {
	var request dto.ExerciseRequest
	id := c.Param("id")
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	exerciseUpdate, err := handler.service.UpdateExercise(id, request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, exerciseUpdate)
}
func (handler *ExerciseHandler) DeleteExercise(c *gin.Context) {
	id := c.Param("id")
	err := handler.service.DeleteExercise(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"Error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"Result": "It was successfully deleted"})
}

func (handler *ExerciseHandler) GetExercises(c *gin.Context) {
	var request dto.ExerciseSearchRequest
	if err := c.ShouldBindQuery(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid query parameters"})
		return
	}
	exercises, err := handler.service.GetExercises(request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusAccepted, exercises)
}

func (handler *ExerciseHandler) GetExerciseById(c *gin.Context) {
	id := c.Param("id")
	exercise, err := handler.service.GetExerciseById(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, exercise)
}
