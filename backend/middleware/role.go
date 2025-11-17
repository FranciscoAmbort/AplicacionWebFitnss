package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func CheckAdmin() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, ok := c.Get("role")
		if !ok || role != "admin" {
			c.JSON(http.StatusForbidden, gin.H{"error": "admin only"})
			c.Abort()
			return
		}
		c.Next()
	}
}

func CheckUser() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, ok := c.Get("role")
		if !ok || role != "user" {
			c.JSON(http.StatusForbidden, gin.H{"error": "user only"})
			c.Abort()
			return
		}
		c.Next()
	}
}
