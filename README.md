# PlayMate — Find Your Team. Book the Court. Play.

A platform for random players who want to play team games — **football, cricket, badminton** — but don't have a team. Browse open games in your city, join one (slots fill live), host your own game, and book top turfs and sports facilities by the hour.

Built as a hands-on DevOps project: Node.js + Express app, containerised with Docker, image pushed to **Amazon ECR (Public registry)**, and run on **Amazon ECS (Fargate)**.

## Features

- Light, bright UI — browse games by sport (football / cricket / badminton) and by city
- Cities: **Nagpur, Pune, Mumbai, Bengaluru**
- Top turfs & facilities, e.g. Nagpur's **Wings Arena, Ghate Turf and Joggers Park (Civil Lines)**
- Join a game — player list and slots-left update immediately
- Host/create a game at a court, with level and price per player
- Book a court slot; double-booking the same slot is blocked
- My Bookings view
- REST API + `/health` endpoint
- In-memory seeded data (8 games, 13 courts across 4 cities) — no database setup needed for the demo. Prices shown are sample/demo prices — verify with the venue.

## Tech stack

| Layer | Tech |
|---|---|
| Backend | Node.js + Express (REST API, port 8000) |
| Frontend | HTML / CSS / JavaScript (no build step, served from `public/`) |
| Container | Docker (`node:20-alpine`, non-root, healthcheck) |
| Image registry | Amazon ECR — Public registry (`public.ecr.aws/<alias>/<repo>`) |
| Compute | Amazon ECS on AWS Fargate (serverless containers) |
| Monitoring | Amazon CloudWatch Container Insights |
| Alternatives included | Terraform (ECR + ECS + ALB), Jenkins CI/CD pipeline |

## Architecture

```
 Developer (Ubuntu / EC2)
    |  docker build -> docker push
    v
 [ Amazon ECR Public Registry ]
    public.ecr.aws/<alias>/playmate:latest
    |
    |  ECS pulls image
    v
 [ Amazon ECS Fargate Cluster ]
    Task: playmate container :8000
    Security group: inbound TCP 8000 (and 80) from 0.0.0.0/0
    |
    v
 Player browser -> http://<task-public-ip>:8000
```

```mermaid
flowchart LR
  D[Developer] -->|docker build & push| ECR[(Amazon ECR Public)]
  ECR -. pull image .-> ECS[ECS Fargate Task<br/>playmate :8000]
  U[Player Browser] -->|http://task-public-ip:8000| ECS
```

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/cities` | List cities |
| GET | `/api/games?sport=football&city=Nagpur` | List games (optional sport + city filters) |
| POST | `/api/games` | Create a game |
| POST | `/api/games/:id/join` | Join a game `{ "name": "Parth" }` |
| GET | `/api/courts?sport=cricket&city=Pune` | List courts (optional sport + city filters) |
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

## Deploy to AWS ECS + ECR (step by step)

This is the main deployment route used for this project, following the ECS/ECR documentation steps.

### Step 1 — Ubuntu setup and clone the project

```bash
sudo apt update -y
git clone <your-playmate-repo-url>
ls
cd playmate-app
```

### Step 2 — Install Docker

```bash
sudo apt install docker.io -y
docker --version
```

### Step 3 — Install AWS CLI v2

```bash
sudo apt remove awscli
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install
aws --version
```

### Step 4 — Configure AWS credentials

Create an IAM user in the AWS Console and generate access keys from **IAM → Users → Security credentials → Create access key**, then:

```bash
aws configure
# AWS Access Key ID:     <your access key>
# AWS Secret Access Key: <your secret key>
# Default region name:   ap-south-1
# Default output format: json
```

> ⚠️ **Never commit access keys to GitHub or share them.** Keep them only in `~/.aws/credentials` on your machine, and rotate/delete them if they are ever exposed.

### Step 5 — Create a public ECR repository and push the image

In the AWS Console: **ECR → Public registry → Repositories → Create repository**. Note the repository URI — it looks like:

```
public.ecr.aws/<alias>/playmate
```

Then log in, build, tag and push:

```bash
# ECR Public login (public registry auth is in us-east-1)
aws ecr-public get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin public.ecr.aws

docker build -t playmate:latest .
docker tag playmate:latest public.ecr.aws/<alias>/playmate:latest
docker push public.ecr.aws/<alias>/playmate:latest
```

### Step 6 — Create the ECS cluster

In the AWS Console: **ECS → Clusters → Create cluster**

- Infrastructure: **AWS Fargate (serverless)**
- Monitoring: turn **Container Insights** on

### Step 7 — Create the task definition

**ECS → Task definitions → Create new task definition**

- Launch type: **AWS Fargate**
- Container name: `playmate`
- Container image: `public.ecr.aws/<alias>/playmate:latest`
- Container port: **8000** (TCP)
- Task execution IAM role: a role with `AmazonECSTaskExecutionRolePolicy` (ECS can create/use `ecsTaskExecutionRole`) so ECS can pull the image and write logs

### Step 8 — Run the task

**ECS → Clusters → your cluster → Tasks → Run new task**

- Launch type: **Fargate**
- Task definition: the one from Step 7
- Desired tasks: **1**
- Networking: default VPC/subnet, **assign a public IP**
- Security group inbound rules:
  - Custom TCP **8000** from `0.0.0.0/0`
  - Custom TCP **80** from `0.0.0.0/0`

### Step 9 — Access the app

Open the running task, copy its **public IP**, and visit:

```
http://<task-public-ip>:8000
```

Check `http://<task-public-ip>:8000/health` too — it should return `{"status":"ok",...}`.

> Note: this route has no load balancer, so the URL is the task's public IP. If the task stops/restarts, the IP changes. Stop the task when you're done to avoid charges.

## Alternative deployment options (included in this repo)

- **Terraform** (`terraform/`): provisions a private ECR repo, ECS Fargate service and an Application Load Balancer as code — `terraform init && terraform apply`, then push the image to the `ecr_repository_url` output and open the `alb_dns_name` output. `terraform destroy` cleans up.
- **Jenkins** (`Jenkinsfile`): CI/CD pipeline — Checkout → Test → Build & Push to ECR → Deploy to ECS. Replace `YOUR_AWS_ACCOUNT_ID` and check region/cluster/service names; the Jenkins agent needs Docker plus AWS credentials with ECR push + ECS update permissions.
- `ecs/task-definition.json` is a task definition template for CLI/console use (replace `YOUR_AWS_ACCOUNT_ID`).

## Project structure

```
playmate-app/
├── app.js                  # Express server + REST API (port 8000)
├── package.json
├── test.js                 # smoke tests (npm test)
├── public/                 # frontend (no build step)
│   ├── index.html
│   ├── style.css           # light theme
│   └── app.js
├── Dockerfile              # node:20-alpine, non-root, healthcheck
├── docker-compose.yaml
├── Jenkinsfile             # CI/CD to ECR + ECS (alternative)
├── ecs/
│   └── task-definition.json
└── terraform/              # IaC alternative (ECR + ECS + ALB)
    ├── main.tf
    ├── variables.tf
    └── outputs.tf
```

## What I learned

- ECR is where images live; ECS is where they run.
- ECR Public registry login uses `aws ecr-public get-login-password` in `us-east-1`, even when the app runs in `ap-south-1`.
- Fargate task definitions: CPU/memory, container port mapping, and the task execution IAM role.
- Security groups decide reachability — the app port (8000) must be open inbound, or the task runs but nobody can reach it.
- Container Insights gives per-task CPU/memory visibility in CloudWatch.

## Next steps for production

- Data is in-memory and resets on restart — swap in DynamoDB/RDS for persistence.
- Add auth (Cognito), payments, and HTTPS.
- Put an ALB in front (see `terraform/`) for a stable URL and health-checked scaling.

## Author

**Parth Deshmukh**
- GitHub: https://github.com/Parth-Deshmukh-2004
- LinkedIn: https://www.linkedin.com/in/parthdeshmukh2004/
