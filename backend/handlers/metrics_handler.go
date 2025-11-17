package handlers

import (
	"net/http"
	"strconv"
	"time"

	"gorilas-trabajo/backend/services"

	"github.com/gin-gonic/gin"
)

type MetricsHandler struct {
	metricsService services.MetricsServiceInterface
}

func NewMetricsHandler(metricsService services.MetricsServiceInterface) *MetricsHandler {
	return &MetricsHandler{
		metricsService: metricsService,
	}
}

func (h *MetricsHandler) GetTop3RoutinesByProfile(c *gin.Context) {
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

	result, err := h.metricsService.GetTop3RoutinesByProfile(userIdStr)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, result)
}

func (h *MetricsHandler) GetWeeklyWorkoutFrequencyByProfile(c *gin.Context) {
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

	year := time.Now().Year()
	if val := c.Query("year"); val != "" {
		if parsed, err := strconv.Atoi(val); err == nil && parsed > 0 {
			year = parsed
		}
	}

	result, err := h.metricsService.GetWeeklyWorkoutFrequencyByProfile(userIdStr, year)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, result)
}

func (h *MetricsHandler) GetMonthlyWorkoutFrequencyByProfile(c *gin.Context) {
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

	// Por defecto ponemos 6 meses, por si el usuario no nos envia
	months := 6
	if val := c.Query("months"); val != "" {
		if parsed, err := strconv.Atoi(val); err == nil && parsed > 0 {
			months = parsed
		}
	}

	result, err := h.metricsService.GetMonthlyWorkoutFrequencyByProfile(userIdStr, months)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, result)
}

func (h *MetricsHandler) GetTotalProfiles(c *gin.Context) {
	_, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User unauthorized"})
		return
	}
	result, err := h.metricsService.GetTotalProfiles()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, result)
}
func (h *MetricsHandler) GetMostPopularRoutines(c *gin.Context) {
	_, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User unauthorized"})
		return
	}
	result, err := h.metricsService.GetMostPopularRoutines()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, result)
}

func (h *MetricsHandler) GetMostPopularExercises(c *gin.Context) {
	_, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User unauthorized"})
		return
	}
	result, err := h.metricsService.GetMostPopularExercises()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, result)
}
