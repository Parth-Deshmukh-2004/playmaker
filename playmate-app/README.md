# PlayMate — Find Your Team. Book the Court. Play.

A platform for random players who want to play team games — **football, cricket, badminton** — but don't have a team. Browse open games, join one (slots fill live), host your own game, and book courts by the hour.

Built as a production-style DevOps project: Node.js + Express, Docker, Jenkins CI/CD, Amazon ECR + ECS Fargate behind an Application Load Balancer, infrastructure with Terraform.

## Architecture

```
 Browser
    |
    v
 [ Application Load Balancer :80 ]
    |  health check GET /health
    v
 [ ECS Fargate Service ] ---- pulls image ----> [ Amazon ECR ]
    |  task: playmate container :8000                ^
    v                                                 |
 [ Express app + static frontend ]         [ Jenkins CI/CD ]
                                               build -> test -> push -> deploy
```

```mermaid
flowchart LR
  U[Player Browser] --> ALB[ALB :80]
  ALB --> ECS[ECS Fargate<br/>playmate :8000]
  ECS -. pull image .-> ECR[(Amazon ECR)]
  J[Jenkins] -->|docker push| ECR
  J -->|update-service| ECS
  TF[Terraform] --> ECR
  TF --> ALB
  TF --> ECS
```

## Features

- Browse games by sport (football / cricket / badminton) with live slot bars
- Join a game — player list and slots-left update immediately
- Host/create a game at a court, with level and price per player
- Book a court slot; double-booking the same slot is blocked
- My Bookings view
- REST API + `/health` endpoint for ALB target-group health checks
- In-memory seeded data (6 games, 6 courts in Pune) — no database setup needed for the demo

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | ALB health check |
| GET | `/api/games?sport=football` | List games (optional sport filter) |
| POST | `/api/games` | Create a game |
| POST | `/api/games/:id/join` | Join a game `{ "name": "Parth" }` |
| GET | `/api/courts?sport=cricket` | List courts |
| POST | `/api/bookings` | Book a court `{ courtId, date, slot, name }` |
| GET | `/api/bookings?name=Parth` | My bookings |

## Run locally

```bash
npm install
npm start          # http://localhost:8000
npm test           # smoke tests
```

## Run with Docker

```bash
docker build -t playmate:latest .
docker run -d --name playmate -p 8000:8000 playmate:latest
# or
docker compose up -d
curl http://localhost:8000/health
```

## Deploy to AWS ECS + ECR

### Option A — Terraform (recommended)

```bash
cd terraform
terraform init
terraform apply
```

This creates the ECR repo, ECS cluster/service (Fargate), ALB, security groups, IAM execution role and log group. Note the outputs: `ecr_repository_url` and `alb_dns_name`.

Then build and push the image (ECS tasks will keep retrying until the image exists):

```bash
export AWS_REGION=ap-south-1
export ECR_URL=<ecr_repository_url from terraform output>

aws ecr get-login-password --region $AWS_REGION | \
  docker login --username AWS --password-stdin $ECR_URL
docker build -t playmate:latest .
docker tag playmate:latest $ECR_URL:latest
docker push $ECR_URL:latest

aws ecs update-service --cluster playmate-cluster \
  --service playmate-service --force-new-deployment --region $AWS_REGION
```

Open the `alb_dns_name` output in your browser. Destroy everything when done:

```bash
cd terraform && terraform destroy
```

### Option B — Jenkins CI/CD

1. Create the infra once with Terraform (above), or create ECR repo + ECS cluster/service manually using `ecs/task-definition.json` (replace `YOUR_AWS_ACCOUNT_ID`).
2. In `Jenkinsfile`, replace `YOUR_AWS_ACCOUNT_ID` and check region/cluster/service names.
3. Give the Jenkins agent AWS credentials with ECR push + ECS update permissions, plus Docker.
4. Create a Pipeline job pointing at this repo. Stages: Checkout → Test → Build & Push to ECR → Deploy to ECS.

## Project structure

```
playmate-app/
├── app.js                  # Express server + REST API (port 8000)
├── package.json
├── test.js                 # smoke tests (npm test)
├── public/                 # frontend (no build step)
│   ├── index.html
│   ├── style.css
│   └── app.js
├── Dockerfile              # node:20-alpine, non-root, healthcheck
├── docker-compose.yaml
├── Jenkinsfile             # CI/CD to ECR + ECS
├── ecs/
│   └── task-definition.json
└── terraform/
    ├── main.tf             # ECR + ECS Fargate + ALB
    ├── variables.tf
    └── outputs.tf          # ECR URL + ALB DNS
```

## Notes / next steps for production

- Data is in-memory and resets on restart — swap in DynamoDB/RDS for persistence.
- Add auth (Cognito), payments, and HTTPS (ACM certificate on the ALB).
- Scale `desired_count` in Terraform for more tasks.
