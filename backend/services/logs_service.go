package services

import (
	"gorilas-trabajo/backend/dto"
	"gorilas-trabajo/backend/model"
	"gorilas-trabajo/backend/repositories"
	"time"
)

type LogServiceInterface interface {
	SaveLog(dto dto.LogRequest) error
	GetLogs(filters dto.LogSearchRequest) ([]model.Log, error)
}

type LogService struct {
	repo repositories.LogRepositoryInterface
}

func NewLogService(repo repositories.LogRepositoryInterface) *LogService {
	return &LogService{repo: repo}
}

func (s *LogService) SaveLog(req dto.LogRequest) error {
	log := model.Log{
		Timestamp:  time.Now(),
		Method:     req.Method,
		Path:       req.Path,
		UserID:     req.UserID,
		StatusCode: req.StatusCode,
		Duration:   req.Duration,
	}
	return s.repo.SaveLog(log)
}

func (s *LogService) GetLogs(filters dto.LogSearchRequest) ([]model.Log, error) {
	return s.repo.GetLogs(filters)
}
