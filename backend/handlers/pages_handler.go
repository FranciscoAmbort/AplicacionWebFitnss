package handlers

import "github.com/gin-gonic/gin"

func LoginPage(c *gin.Context) {
	c.HTML(200, "layout", gin.H{"TemplateName": "login"})
}

func RegisterPage(c *gin.Context) {
	c.HTML(200, "layout", gin.H{"TemplateName": "register"})
}

func IndexPage(c *gin.Context) {
	c.Redirect(302, "/home")
}

func ProfilePage(c *gin.Context) {
	c.HTML(200, "layout", gin.H{"TemplateName": "profile"})
}

func ExercisesPage(c *gin.Context) {
	c.HTML(200, "layout", gin.H{"TemplateName": "exercises"})
}

func HomePage(c *gin.Context) {
	c.HTML(200, "layout", gin.H{"TemplateName": "home"})
}

func TrainPage(c *gin.Context) {
	c.HTML(200, "layout", gin.H{"TemplateName": "train"})
}

func HistoryPage(c *gin.Context) {
	c.HTML(200, "layout", gin.H{"TemplateName": "history"})
}
