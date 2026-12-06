variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "ap-south-1"
}
variable "app_name" {
  description = "Application name"
  type        = string
  default     = "playmate"
}
variable "image_tag" {
  description = "ECR image tag to deploy"
  type        = string
  default     = "latest"
}
variable "container_port" {
  description = "Port the app listens on"
  type        = number
  default     = 8000
}
variable "desired_count" {
  description = "Number of ECS tasks"
  type        = number
  default     = 1
}
