package model

import "time"

type Log struct {
	ID         string    `bson:"_id,omitempty" json:"id,omitempty"`
	Timestamp  time.Time `bson:"timestamp" json:"timestamp"`
	Method     string    `bson:"method" json:"method"`
	Path       string    `bson:"path" json:"path"`
	StatusCode int       `bson:"status_code" json:"status_code"`
	Duration   int64     `bson:"duration_ms" json:"duration_ms"`
	UserID     string    `bson:"user_id,omitempty" json:"user_id,omitempty"`
}
