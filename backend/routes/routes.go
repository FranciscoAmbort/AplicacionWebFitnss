package routes

import (
	"gorilas-trabajo/backend/handlers"
	"gorilas-trabajo/backend/middleware"

	"github.com/gin-gonic/gin"
)

func SetupRoutes(
	r *gin.Engine,
	userH *handlers.UserHandler,
	profileH *handlers.ProfileHandler,
	exerciseH *handlers.ExerciseHandler,
	routineH *handlers.RoutineHandler,
	authH *handlers.AuthHandler,
	workoutH *handlers.WorkoutHandler,
	metricsH *handlers.MetricsHandler,
	logH *handlers.LogHandler,
) {

	// --- AÑADIR ESTAS LÍNEAS AL INICIO ---
	// Rutas para servir las páginas HTML
	r.GET("/", handlers.IndexPage)
	r.GET("/login", handlers.LoginPage)
	r.GET("/register", handlers.RegisterPage)
	r.GET("/profile", handlers.ProfilePage)
	r.GET("/exercises", handlers.ExercisesPage)

	r.GET("/home", handlers.HomePage)
	r.GET("/train", handlers.TrainPage)
	r.GET("/history", handlers.HistoryPage)

	pub := r.Group("/api")
	{
		pub.POST("/auth/register", authH.Register)
		pub.POST("/auth/login", authH.LogIn)
	}

	priv := r.Group("/api")
	priv.Use(middleware.AuthMiddleware())

	// Rutas comunes (disponibles para cualquier rol autenticado)
	{

		priv.GET("/exercises", exerciseH.GetExercises)
		priv.GET("/exercises/:id", exerciseH.GetExerciseById)

		priv.GET("/users/me", userH.GetUserByID)
		priv.PUT("/users", userH.UpdateUser)
		priv.DELETE("/users", userH.DeleteUser)
		priv.PUT("/user/password", userH.UpdatePassword)

		priv.GET("/routines", routineH.GetRoutines)
		priv.GET("/routines/:id", routineH.GetRoutineById)
		priv.GET("/users/:id/routines", routineH.GetRoutinesByUser)

		priv.GET("/workouts", workoutH.GetWorkout)
		priv.GET("/workouts/:id", workoutH.GetWorkoutById)
	}

	// Solo ADMIN
	admin := priv.Group("/admin")
	admin.Use(middleware.CheckAdmin())
	{
		admin.POST("/exercises", exerciseH.CreateExercise)
		admin.PUT("/exercises/:id", exerciseH.UpdateExercise)
		admin.DELETE("/exercises/:id", exerciseH.DeleteExercise)

		admin.GET("/users", userH.GetUsers)
		admin.GET("/profiles", profileH.GetProfiles)
		//metricas
		admin.GET("/metrics/total-profile", metricsH.GetTotalProfiles)
		admin.GET("/metrics/popular-routines", metricsH.GetMostPopularRoutines)
		admin.GET("/metrics/popular-exercises", metricsH.GetMostPopularExercises)

		admin.GET("/logs", logH.GetLogs)
	}

	// Solo USER
	user := priv.Group("/user")
	user.Use(middleware.CheckUser())
	{
		user.POST("/profiles", profileH.CreateProfile)
		user.PUT("/profiles", profileH.UpdateProfile)
		user.DELETE("/profiles", profileH.DeleteProfile)
		user.GET("/profiles/me", profileH.GetProfileByID)

		user.POST("/routines", routineH.CreateRoutine)
		user.POST("/duplicate/:id", routineH.DuplicateRoutine)
		user.PUT("/routines/:id", routineH.UpdateRoutine)
		user.DELETE("/routines/:id", routineH.DeleteRoutine)

		user.POST("/routines/:id/exercises", routineH.AddExerciseToRoutine)
		user.PUT("/routines/:id/exercises/:exerciseId", routineH.UpdateExerciseInRoutine)
		user.DELETE("/routines/:id/exercises/:exerciseId", routineH.RemoveExerciseFromRoutine)

		user.POST("/workouts", workoutH.CreateWorkout)
		user.PUT("/workouts/:id", workoutH.UpdateWorkout)
		user.DELETE("/workouts/:id", workoutH.DeleteWorkout)
		user.PATCH("/workouts/:id", workoutH.FinishWorkout) //Asigna la duracion al entrenamiento
		user.POST("/workouts/:id", workoutH.AddExerciseToWorkout)
		user.PUT("/workouts/:id/exercises/:exerciseId", workoutH.UpdateExerciseInWorkout)
		user.DELETE("/workouts/:id/exercises/:exerciseId", workoutH.RemoveExerciseFromWorkout)
		user.GET("/workouts/me", workoutH.GetWorkoutByUser)
		//metricas

		user.GET("/metrics/top-routines", metricsH.GetTop3RoutinesByProfile)
		user.GET("/metrics/weekly-frecuency", metricsH.GetWeeklyWorkoutFrequencyByProfile)
		user.GET("/metrics/monthly-frecuency", metricsH.GetMonthlyWorkoutFrequencyByProfile)
	}
}
