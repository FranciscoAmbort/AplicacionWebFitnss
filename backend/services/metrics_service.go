package services

import (
	"errors"
	"fmt"
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/repositories"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type MetricsServiceInterface interface {
	GetTop3RoutinesByProfile(profileID string) (dto.TopRoutinesResponse, error)
	GetWeeklyWorkoutFrequencyByProfile(userID string, year int) (dto.WorkoutWeeklyFrequencyResponse, error)
	GetMonthlyWorkoutFrequencyByProfile(profileID string, monthsBack int) (dto.WorkoutMonthlyFrequencyResponse, error)
	GetTotalProfiles() (int64, error)
	GetMostPopularRoutines() ([]dto.RoutineUsageDTO, error)
	GetMostPopularExercises() ([]dto.ExerciseUsageDTO, error)
}

type MetricsService struct {
	metricsRepo  repositories.MetricsRepositoryInterface
	profileRepo  repositories.ProfileRepositoryInterface
	routineRepo  repositories.RoutineRepositoryInterface
	exerciseRepo repositories.ExerciseRepositoryInterface
}

func NewMetricsService(
	metricsRepo repositories.MetricsRepositoryInterface,
	profileRepo repositories.ProfileRepositoryInterface,
	routineRepo repositories.RoutineRepositoryInterface,
	exerciseRepo repositories.ExerciseRepositoryInterface,
) *MetricsService {
	return &MetricsService{
		metricsRepo:  metricsRepo,
		profileRepo:  profileRepo,
		routineRepo:  routineRepo,
		exerciseRepo: exerciseRepo,
	}
}

func (service *MetricsService) GetTop3RoutinesByProfile(userID string) (dto.TopRoutinesResponse, error) {
	// 1. Buscar el perfil
	oid, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return dto.TopRoutinesResponse{}, errors.New("invalid profile ID")
	}

	_, err = service.profileRepo.GetProfileByID(oid)
	if err != nil {
		return dto.TopRoutinesResponse{}, errors.New("profile not found")
	}

	// 2. Buscar las top 3 rutinas del usuario (ya excluye entrenamientos libres)
	routines, err := service.metricsRepo.GetTop3RoutinesByUser(oid)
	if err != nil {
		return dto.TopRoutinesResponse{}, err
	}

	// 3. Mapear resultados
	var top3 []dto.RoutineUsageDTO
	for _, r := range routines {
		routineID, ok := r["_id"].(primitive.ObjectID)
		if !ok {
			continue
		}

		count := 0
		switch v := r["usageCount"].(type) {
		case int32:
			count = int(v)
		case int64:
			count = int(v)
		case float64:
			count = int(v)
		}

		routine, err := service.routineRepo.GetRoutineById(routineID)
		name := ""
		if err == nil {
			name = routine.Name
		}

		top3 = append(top3, dto.RoutineUsageDTO{
			RoutineID:   routineID.Hex(),
			RoutineName: name,
			UsageCount:  count,
		})
	}

	return dto.TopRoutinesResponse{
		UserID: oid.Hex(),
		Top3:   top3,
	}, nil
}

func (service *MetricsService) GetWeeklyWorkoutFrequencyByProfile(userID string, year int) (dto.WorkoutWeeklyFrequencyResponse, error) {
	oid, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		return dto.WorkoutWeeklyFrequencyResponse{}, errors.New("invalid profile ID")
	}

	results, err := service.metricsRepo.GetWeeklyWorkoutFrequencyByUser(oid, year)
	if err != nil {
		return dto.WorkoutWeeklyFrequencyResponse{}, err
	}

	var workoutsByWeek []dto.WeeklyWorkout
	for _, r := range results {
		id, ok := r["_id"].(bson.M)
		if !ok {
			continue
		}

		yearVal := int(id["year"].(int32))
		weekVal := int(id["week"].(int32))
		count := 0

		switch v := r["totalWorkouts"].(type) {
		case int32:
			count = int(v)
		case int64:
			count = int(v)
		case float64:
			count = int(v)
		}

		workoutsByWeek = append(workoutsByWeek, dto.WeeklyWorkout{
			Week:          fmt.Sprintf("%04d-W%02d", yearVal, weekVal),
			TotalWorkouts: count,
		})
	}

	return dto.WorkoutWeeklyFrequencyResponse{
		UserID:         oid.Hex(),
		WorkoutsByWeek: workoutsByWeek,
	}, nil
}

func (service *MetricsService) GetMonthlyWorkoutFrequencyByProfile(userID string, monthsBack int) (dto.WorkoutMonthlyFrequencyResponse, error) {
	oid, err := primitive.ObjectIDFromHex(userID)

	results, err := service.metricsRepo.GetMonthlyWorkoutFrequencyByUser(oid, monthsBack)
	if err != nil {
		return dto.WorkoutMonthlyFrequencyResponse{}, err
	}

	var workoutsByMonth []dto.MonthlyWorkout
	for _, r := range results {
		id, ok := r["_id"].(bson.M)
		if !ok {
			continue
		}

		year := int(id["year"].(int32))
		month := int(id["month"].(int32))
		count := 0

		switch v := r["totalWorkouts"].(type) {
		case int32:
			count = int(v)
		case int64:
			count = int(v)
		case float64:
			count = int(v)
		}

		workoutsByMonth = append(workoutsByMonth, dto.MonthlyWorkout{
			Month:         fmt.Sprintf("%04d-%02d", year, month),
			TotalWorkouts: count,
		})
	}

	return dto.WorkoutMonthlyFrequencyResponse{
		UserID:          oid.Hex(),
		WorkoutsByMonth: workoutsByMonth,
	}, nil
}

func (service *MetricsService) GetTotalProfiles() (int64, error) {
	return service.metricsRepo.GetTotalProfiles()
}
func (service *MetricsService) GetMostPopularRoutines() ([]dto.RoutineUsageDTO, error) {
	// 1. Obtener las rutinas más usadas (toda la colección)
	routines, err := service.metricsRepo.GetMostPopularRoutines()
	if err != nil {
		return nil, err
	}

	// 2. Mapear resultados al DTO
	var top3 []dto.RoutineUsageDTO
	for _, r := range routines {
		// Asegurar tipo ObjectID
		routineID, ok := r["_id"].(primitive.ObjectID)
		if !ok {
			continue
		}

		// Convertir count
		count := 0
		switch v := r["usageCount"].(type) {
		case int32:
			count = int(v)
		case int64:
			count = int(v)
		case float64:
			count = int(v)
		}

		// Obtener nombre de la rutina
		routine, err := service.routineRepo.GetRoutineById(routineID)
		name := ""
		if err == nil {
			name = routine.Name
		}

		top3 = append(top3, dto.RoutineUsageDTO{
			RoutineID:   routineID.Hex(),
			RoutineName: name,
			UsageCount:  count,
		})
	}

	return top3, nil
}
func (service *MetricsService) GetMostPopularExercises() ([]dto.ExerciseUsageDTO, error) {
	// 1. Obtener los ejercicios más usados (toda la colección)
	exercises, err := service.metricsRepo.GetMostPopularExercises()
	if err != nil {
		return nil, err
	}

	// 2. Mapear resultados al DTO
	var top3 []dto.ExerciseUsageDTO
	for _, e := range exercises {
		// Asegurar tipo ObjectID
		exerciseID, ok := e["_id"].(primitive.ObjectID)
		if !ok {
			continue
		}

		// Convertir count
		count := 0
		switch v := e["usageCount"].(type) {
		case int32:
			count = int(v)
		case int64:
			count = int(v)
		case float64:
			count = int(v)
		}

		// Obtener nombre del ejercicio
		exercise, err := service.exerciseRepo.GetExerciseById(exerciseID)
		name := ""
		if err == nil {
			name = exercise.Name
		}

		top3 = append(top3, dto.ExerciseUsageDTO{
			ExerciseID:   exerciseID.Hex(),
			ExerciseName: name,
			UsageCount:   count,
		})
	}

	return top3, nil
}
