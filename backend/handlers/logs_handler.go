package handlers

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/services"
	"net/http"

	"github.com/gin-gonic/gin"
)

type LogHandler struct {
	service services.LogServiceInterface
}

func NewLogHandler(service services.LogServiceInterface) *LogHandler {
	return &LogHandler{
		service: service,
	}
}

func (h *LogHandler) GetLogs(c *gin.Context) {
	var request dto.LogSearchRequest
	if err := c.ShouldBindQuery(&request); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid query parameters"})
		return
	}
	logs, err := h.service.GetLogs(request)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, logs)
}
