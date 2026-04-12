up:
	docker compose up -d

down:
	docker compose down

build:
	docker compose build --no-cache

test:
	docker compose exec api pytest -v

test-cov:
	docker compose exec api pytest --cov=app --cov-report=term-missing

lint:
	ruff check .

migrate:
	docker compose exec api alembic upgrade head

migration:
	docker compose exec api alembic revision --autogenerate -m "$(m)"

rollback:
	docker compose exec api alembic downgrade -1
