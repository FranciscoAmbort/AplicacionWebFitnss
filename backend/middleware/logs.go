package middleware

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/services"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

func LoggerMiddleware(logService *services.LogService) gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		if !strings.HasPrefix(c.Request.URL.Path, "/api") {
			c.Next()
			return
		}
		c.Next()
		duration := time.Since(start)

		userID, exists := c.Get("user_id")
		var userIDStr string
		if exists {
			if uid, ok := userID.(string); ok {
				userIDStr = uid
			}
		}

		logReq := dto.LogRequest{
			Method:     c.Request.Method,
			Path:       c.Request.URL.Path,
			StatusCode: c.Writer.Status(),
			Duration:   duration.Milliseconds(),
			UserID:     userIDStr,
		}

		_ = logService.SaveLog(logReq)
	}
}
