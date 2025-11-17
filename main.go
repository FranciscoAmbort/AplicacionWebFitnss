package main

import (
	"log"

	"gorilas-trabajo/backend/database"
	"gorilas-trabajo/backend/handlers"
	"gorilas-trabajo/backend/middleware"
	"gorilas-trabajo/backend/repositories"
	"gorilas-trabajo/backend/routes"
	"gorilas-trabajo/backend/services"

	"github.com/gin-gonic/gin"
)

// === Variables globales ===
var (
	userHandler     *handlers.UserHandler
	profileHandler  *handlers.ProfileHandler
	exerciseHandler *handlers.ExerciseHandler
	routineHandler  *handlers.RoutineHandler
	workoutHandler  *handlers.WorkoutHandler
	authHandler     *handlers.AuthHandler
	metricsH        *handlers.MetricsHandler
	router          *gin.Engine
	logH            *handlers.LogHandler
)

func main() {
	router = gin.Default()

	// --- AÑADIR ESTAS LÍNEAS ---
	// Cargar templates HTML
	router.LoadHTMLGlob("backend/templates/*")

	// Servir archivos estáticos
	router.Static("/static", "./backend/static")
	// ----------------------------

	dependencies()
	db := database.NewMongoDB()
	logRepo := repositories.NewLogRepository(db)
	logService := services.NewLogService(logRepo)
	router.Use(middleware.LoggerMiddleware(logService))
	mappingRoutes()
	log.Println("Servidor iniciado en http://localhost:8080")
	router.Run(":8080")
}

// === Configuración de rutas ===
func mappingRoutes() {
	routes.SetupRoutes(
		router,
		userHandler,
		profileHandler,
		exerciseHandler,
		routineHandler,
		authHandler,
		workoutHandler,
		metricsH,
		logH,
	)
}

// === Inyección de dependencias ===
func dependencies() {
	var db database.DB

	var (
		userRepo     repositories.UserRepositoryInterface
		profileRepo  repositories.ProfileRepositoryInterface
		exerciseRepo repositories.ExerciseRepositoryInterface
		routineRepo  repositories.RoutineRepositoryInterface
		workoutRepo  repositories.WorkoutRepositoryInterface
		metricsRepo  repositories.MetricsRepositoryInterface
		logsRepo     repositories.LogRepositoryInterface
	)

	var (
		userService     services.UserServiceInterface
		profileService  services.ProfileServiceInterface
		exerciseService services.ExerciseServiceInterface
		routineService  services.RoutineServiceInterface
		workoutService  services.WorkoutServiceInterface
		metricsService  services.MetricsServiceInterface
		logsService     services.LogServiceInterface
	)

	// Conexión a base de datos
	db = database.NewMongoDB()

	// Repositorios
	userRepo = repositories.NewUserRepository(db)
	profileRepo = repositories.NewProfileRepository(db)
	exerciseRepo = repositories.NewExerciseRepository(db)
	routineRepo = repositories.NewRoutineRepository(db)
	workoutRepo = repositories.NewWorkoutRepository(db)
	metricsRepo = repositories.NewMetricsRepository(db)
	logsRepo = repositories.NewLogRepository(db)

	// Servicios
	userService = services.NewUserService(userRepo)
	profileService = services.NewProfileService(profileRepo)
	exerciseService = services.NewExerciseService(exerciseRepo)
	routineService = services.NewRoutineService(routineRepo)
	workoutService = services.NewWorkoutService(workoutRepo, routineRepo)
	metricsService = services.NewMetricsService(metricsRepo, profileRepo, routineRepo, exerciseRepo)
	logsService = services.NewLogService(logsRepo)

	// Handlers
	userHandler = handlers.NewUserHandler(userService)
	profileHandler = handlers.NewProfileHandler(profileService)
	exerciseHandler = handlers.NewExerciseHandler(exerciseService)
	routineHandler = handlers.NewRoutineHandler(routineService)
	workoutHandler = handlers.NewNewWorkoutHandler(workoutService)
	authHandler = handlers.NewAuthHandler(userService)
	metricsH = handlers.NewMetricsHandler(metricsService)
	logH = handlers.NewLogHandler(logsService)
}
