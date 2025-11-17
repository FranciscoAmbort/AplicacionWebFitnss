package handlers

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/services"
	"net/http"

	"github.com/gin-gonic/gin"
)

type RoutineHandler struct {
	service services.RoutineServiceInterface
}

func NewRoutineHandler(service services.RoutineServiceInterface) *RoutineHandler {
	return &RoutineHandler{service: service}
}

func (handler *RoutineHandler) CreateRoutine(c *gin.Context) {
	userID, exist := c.Get("user_id")
	if !exist {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User unauthorized"})
		return
	}

	userIdStr, ok := userID.(string)
	if !ok {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "invalid user type"})
		return
	}

	var request dto.RoutineRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	routine, err := handler.service.CreateRoutine(request, userIdStr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, routine)
}

func (handler *RoutineHandler) UpdateRoutine(c *gin.Context) {
	var request dto.RoutineRequest
	id := c.Param("id")
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	routineUpdate, err := handler.service.UpdateRoutine(id, request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, routineUpdate)
}

func (handler *RoutineHandler) DeleteRoutine(c *gin.Context) {
	id := c.Param("id")
	err := handler.service.DeleteRoutine(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"Result": "It was successfully deleted"})
}

func (handler *RoutineHandler) GetRoutines(c *gin.Context) {
	var request dto.RoutineSearchRequest
	if err := c.ShouldBindQuery(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid query parameters"})
		return
	}
	routines, err := handler.service.GetRoutines(request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, routines)
}

func (handler *RoutineHandler) GetRoutineById(c *gin.Context) {
	id := c.Param("id")
	routine, err := handler.service.GetRoutineById(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, routine)
}

func (handler *RoutineHandler) GetRoutinesByUser(c *gin.Context) {
	userID := c.Param("id")

	routines, err := handler.service.GetRoutinesByUser(userID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, routines)
}

func (handler *RoutineHandler) AddExerciseToRoutine(c *gin.Context) {
	routineID := c.Param("id")

	var request dto.RoutineExerciseRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	err := handler.service.AddExerciseToRoutine(routineID, request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "exercise added successfully"})
}

func (handler *RoutineHandler) UpdateExerciseInRoutine(c *gin.Context) {
	routineID := c.Param("id")
	exerciseID := c.Param("exerciseId")

	var request dto.RoutineExerciseRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	err := handler.service.UpdateExerciseInRoutine(routineID, exerciseID, request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "exercise updated successfully"})
}

func (handler *RoutineHandler) RemoveExerciseFromRoutine(c *gin.Context) {
	routineID := c.Param("id")
	exerciseID := c.Param("exerciseId")

	err := handler.service.RemoveExerciseFromRoutine(routineID, exerciseID)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "exercise removed successfully"})
}

func (handler *RoutineHandler) DuplicateRoutine(c *gin.Context) {
	id := c.Param("id")
	routine, err := handler.service.DuplicateRoutine(id)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, routine)
}