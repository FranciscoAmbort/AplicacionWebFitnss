package dto

import "time"

type LogRequest struct {
	Method     string `json:"method"`
	Path       string `json:"path"`
	StatusCode int    `json:"status_code"`
	Duration   int64  `json:"duration_ms"`
	UserID     string `json:"user_id,omitempty"`
}

type LogSearchRequest struct {
	DateTo   time.Time `form:"dateTo"`
	DateFrom time.Time `form:"dateFrom"`
}
