terraform {
  required_version = ">= 1.5.0"
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

provider "docker" {}

# Uses the locally built image. keep_locally stops "terraform destroy" from
# deleting it.
resource "docker_image" "app" {
  name         = var.image
  keep_locally = true
}

resource "docker_container" "app" {
  name    = var.container_name
  image   = docker_image.app.image_id
  restart = "unless-stopped"

  env = [
    "APP_VERSION=${var.app_version}",
    "LOG_LEVEL=${var.log_level}",
  ]

  ports {
    internal = var.internal_port
    external = var.external_port
    ip       = "127.0.0.1"
  }
}