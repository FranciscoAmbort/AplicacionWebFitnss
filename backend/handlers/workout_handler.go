package handlers

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/services"
	"net/http"

	"github.com/gin-gonic/gin"
)

type WorkoutHandler struct {
	service services.WorkoutServiceInterface
}

func NewNewWorkoutHandler(service services.WorkoutServiceInterface) *WorkoutHandler {
	return &WorkoutHandler{
		service: service,
	}
}

func (handler *WorkoutHandler) CreateWorkout(c *gin.Context) {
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
	var req dto.WorkoutRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	workout, err := handler.service.CreateWorkout(req, userIdStr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, workout)
}
func (handler *WorkoutHandler) UpdateWorkout(c *gin.Context) {
	var request dto.WorkoutUpdateRequest
	id := c.Param("id")
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	workoutUpdated, err := handler.service.UpdateWorkout(id, request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, workoutUpdated)
}
func (handler *WorkoutHandler) DeleteWorkout(c *gin.Context) {
	id := c.Param("id")
	err := handler.service.DeleteWorkout(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"Error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"Result": "It was successfully deleted"})
}
func (handler *WorkoutHandler) GetWorkout(c *gin.Context) {
	var request dto.WorkoutSearchRequest
	if err := c.ShouldBindQuery(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid query parameters"})
		return
	}
	workouts, err := handler.service.GetWorkout(request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusAccepted, workouts)
}
func (handler *WorkoutHandler) GetWorkoutById(c *gin.Context) {
	id := c.Param("id")
	workout, err := handler.service.GetWorkoutById(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, workout)
}
func (handler *WorkoutHandler) GetWorkoutByRoutine(c *gin.Context) {
	idRoutine := c.Param("id")
	workouts, err := handler.service.GetWorkoutByRoutine(idRoutine)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, workouts)
}
func (handler *WorkoutHandler) GetWorkoutByUser(c *gin.Context) {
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
	workouts, err := handler.service.GetWorkoutByUser(userIdStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, workouts)
}

func (handler *WorkoutHandler) AddExerciseToWorkout(c *gin.Context) {
	workoutID := c.Param("id")

	var request dto.RoutineExerciseRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	err := handler.service.AddExerciseToWorkout(workoutID, request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "exercise added successfully"})
}

func (handler *WorkoutHandler) UpdateExerciseInWorkout(c *gin.Context) {
	workoutID := c.Param("id")
	exerciseID := c.Param("exerciseId")

	var request dto.RoutineExerciseRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	err := handler.service.UpdateExerciseInWorkout(workoutID, exerciseID, request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "exercise updated successfully"})
}

func (handler *WorkoutHandler) RemoveExerciseFromWorkout(c *gin.Context) {
	workoutID := c.Param("id")
	exerciseID := c.Param("exerciseId")

	err := handler.service.RemoveExerciseFromWorkout(workoutID, exerciseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "exercise removed successfully"})
}

func (handler *WorkoutHandler) FinishWorkout(c *gin.Context) {
	id := c.Param("id")
	workout, err := handler.service.FinishWorkout(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, workout)
}
