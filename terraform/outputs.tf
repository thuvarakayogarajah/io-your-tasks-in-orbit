output "url" {
  description = "URL of the app"
  value       = "http://localhost:${var.external_port}"
}

output "container_name" {
  description = "Name of the running container"
  value       = docker_container.app.name
}