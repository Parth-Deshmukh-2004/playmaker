output "ecr_repository_url" {
  description = "Push your Docker image here"
  value       = aws_ecr_repository.app.repository_url
}
output "alb_dns_name" {
  description = "Open this URL in your browser"
  value       = "http://${aws_lb.main.dns_name}"
}
output "ecs_cluster" { value = aws_ecs_cluster.main.name }
output "ecs_service" { value = aws_ecs_service.app.name }
