package dto

type UserRequest struct {
	Name     string `json:"name" binding:"required"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
	Dni      string `json:"dni" binding:"required"`
	Role     string `json:"role" binding:"required"`
}

type UserResponse struct {
	ID       string `json:"_id"`
	Name     string `json:"name"`
	Password string `json:"password"`
	Email    string `json:"email"`
	Dni      string `json:"dni"`
	Role     string `json:"role"`
}

type UserSearchRequest struct {
	Name  string `json:"name"`
	Email string `json:"email"`
	Dni   string `json:"dni"`
	Role  string `json:"role"`
}
type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type RegisterRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=8"`
}
type UpdatePasswordRequest struct {
	Password string `json:"password" binding:"required,min=8"`
}
type AuthResponse struct {
	Token string       `json:"token"`
	User  UserResponse `json:"user"`
	Role  string       `json:"role"`
}
