variable "image" {
  description = "Container image of the app, built locally"
  type        = string
  default     = "ausgabenverwaltung:local"
}

variable "container_name" {
  description = "Name of the container"
  type        = string
  default     = "ausgabenverwaltung-tf"
}

variable "app_version" {
  description = "Version reported by /health"
  type        = string
  default     = "1.0.0"
}

variable "log_level" {
  description = "Log level of the app"
  type        = string
  default     = "INFO"
}

variable "internal_port" {
  description = "Port the app listens on inside the container"
  type        = number
  default     = 8000
}

variable "external_port" {
  description = "Port on the host"
  type        = number
  default     = 8081

  validation {
    condition     = var.external_port > 1024 && var.external_port <= 65535
    error_message = "external_port must be between 1025 and 65535."
  }
}